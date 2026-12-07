import assert from "node:assert/strict";
import { before, after, test } from "node:test";
import { randomUUID } from "node:crypto";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import jwt from "jsonwebtoken";

import { app } from "../src/app";
import { pool } from "../src/db/database";
import { env } from "../src/config/env";
import { hashPassword, verifyPassword } from "../src/utils/password";

const prefix = `integration-${randomUUID()}`;
const password = "IntegrationTest123!";

const adminEmail = `${prefix}-admin@hospital.lb`;
const staffEmail = `${prefix}-staff@hospital.lb`;

let server: Server | undefined;
let baseUrl: string;

let adminCookie: string;
let staffCookie: string;
let staffId: number;

function getCookie(response: Response): string {
  const cookie = response.headers.get("set-cookie");

  assert.ok(cookie, "Authentication cookie is missing.");

  return cookie.split(";")[0];
}

async function request(
  path: string,
  method = "GET",
  body?: object,
  cookie?: string
): Promise<Response> {
  const headers: Record<string, string> = {};

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (cookie) {
    headers.Cookie = cookie;
  }

  return fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

before(async () => {
  // Never run integration tests against production.
  assert.notEqual(env.nodeEnv, "production");
  assert.ok(
    ["localhost", "127.0.0.1", "::1"].includes(env.db.host),
    "Integration tests require a local database."
  );

  await pool.query("SELECT 1");

  server = app.listen(0, "127.0.0.1");

  await new Promise<void>((resolve, reject) => {
    server!.once("listening", resolve);
    server!.once("error", reject);
  });

  const address = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${address.port}/api`;

  // Create isolated test accounts.
  const passwordHash = await hashPassword(password);

  await pool.query(
    `INSERT INTO Users (Email, PasswordHash, Role)
     VALUES ($1, $2, 'Admin')`,
    [adminEmail, passwordHash]
  );

  const { rows } = await pool.query<{ id: number }>(
    `INSERT INTO Users (Email, PasswordHash, Role)
     VALUES ($1, $2, 'Receptionist')
     RETURNING UserID AS "id"`,
    [staffEmail, passwordHash]
  );

  staffId = rows[0].id;

  const adminLogin = await request("/auth/login", "POST", {
    email: adminEmail,
    password,
  });

  assert.equal(adminLogin.status, 200);
  adminCookie = getCookie(adminLogin);

  const staffLogin = await request("/auth/login", "POST", {
    email: staffEmail,
    password,
  });

  assert.equal(staffLogin.status, 200);
  staffCookie = getCookie(staffLogin);
});

after(async () => {
  try {
    if (server) {
      // Remove only accounts created by this test run.
      await pool.query("DELETE FROM Users WHERE Email LIKE $1", [
        `${prefix}-%@hospital.lb`,
      ]);
    }
  } finally {
    try {
      if (server) {
        const runningServer = server;

        await new Promise<void>((resolve, reject) => {
          runningServer.close((error) => {
            if (error) reject(error);
            else resolve();
          });

          runningServer.closeAllConnections();
        });
      }
    } finally {
      await pool.end();
    }
  }
});

test("health endpoint confirms database connection", async () => {
  const response = await request("/health");

  assert.equal(response.status, 200);
});

test("unauthenticated profile request returns 401", async () => {
  const response = await request("/auth/me");

  assert.equal(response.status, 401);
});

test("admin can retrieve the authenticated profile", async () => {
  const response = await request("/auth/me", "GET", undefined, adminCookie);

  assert.equal(response.status, 200);

  const body = await response.json();

  assert.equal(body.data.email, adminEmail);
  assert.equal(body.data.role, "Admin");
  assert.equal("passwordHash" in body.data, false);
  assert.equal("password" in body.data, false);
});

test("login returns a secure authentication cookie", async () => {
  const response = await request("/auth/login", "POST", {
    email: adminEmail,
    password,
  });

  assert.equal(response.status, 200);

  const cookie = response.headers.get("set-cookie");

  assert.ok(cookie);
  assert.match(cookie, /HttpOnly/i);
  assert.match(cookie, /SameSite=Strict/i);
  assert.match(cookie, /Path=\//i);

  const body = await response.json();

  assert.equal("passwordHash" in body.data, false);
  assert.equal("password" in body.data, false);
  assert.equal("token" in body, false);
  assert.equal("token" in body.data, false);
});

test("admin can register a new account", async () => {
  const email = `${prefix}-registered@hospital.lb`;

  const response = await request(
    "/auth/register",
    "POST",
    { email, password, role: "Receptionist" },
    adminCookie
  );

  assert.equal(response.status, 201);

  const body = await response.json();

  assert.equal(body.data.email, email);
  assert.equal(body.data.role, "Receptionist");
  assert.equal("passwordHash" in body.data, false);
  assert.equal("password" in body.data, false);

  const { rows } = await pool.query<{ passwordHash: string }>(
    `SELECT PasswordHash AS "passwordHash"
     FROM Users
     WHERE Email = $1`,
    [email]
  );

  assert.equal(rows.length, 1);
  assert.notEqual(rows[0].passwordHash, password);

  assert.equal(await verifyPassword(password, rows[0].passwordHash), true);
});

test("concurrent registrations cannot create duplicate accounts", async () => {
  const body = {
    email: `${prefix}-duplicate@hospital.lb`,
    password,
    role: "Receptionist",
  };

  const responses = await Promise.all([
    request("/auth/register", "POST", body, adminCookie),
    request("/auth/register", "POST", body, adminCookie),
  ]);

  const statuses = responses.map((response) => response.status);

  assert.deepEqual(statuses.sort(), [201, 409]);

  const { rows } = await pool.query<{ total: number }>(
    "SELECT COUNT(*)::int AS total FROM Users WHERE Email = $1",
    [body.email]
  );

  assert.equal(rows[0].total, 1);
});

test("wrong credentials are rejected", async () => {
  const response = await request("/auth/login", "POST", {
    email: adminEmail,
    password: "WrongPassword!",
  });

  assert.equal(response.status, 401);
});

test("invalid JWT is rejected", async () => {
  const response = await request(
    "/auth/me",
    "GET",
    undefined,
    "access_token=invalid.token.value"
  );

  assert.equal(response.status, 401);
});

test("expired JWT is rejected", async () => {
  const token = jwt.sign({}, env.jwtSecret, {
    subject: String(staffId),
    expiresIn: -60,
    algorithm: "HS256",
  });

  const response = await request(
    "/auth/me",
    "GET",
    undefined,
    `access_token=${token}`
  );

  assert.equal(response.status, 401);

  const body = await response.json();

  assert.equal(body.error, "Token has expired.");
});

test("unauthenticated registration is rejected", async () => {
  const response = await request("/auth/register", "POST", {
    email: `${prefix}-anonymous@hospital.lb`,
    password,
    role: "Admin",
  });

  assert.equal(response.status, 401);
});

test("receptionist cannot create an admin account", async () => {
  const response = await request(
    "/auth/register",
    "POST",
    {
      email: `${prefix}-forbidden@hospital.lb`,
      password,
      role: "Admin",
    },
    staffCookie
  );

  assert.equal(response.status, 403);
});

test("disabled accounts cannot log in", async () => {
  await pool.query("UPDATE Users SET IsActive = FALSE WHERE UserID = $1", [
    staffId,
  ]);

  try {
    const response = await request("/auth/login", "POST", {
      email: staffEmail,
      password,
    });

    assert.equal(response.status, 403);
  } finally {
    await pool.query("UPDATE Users SET IsActive = TRUE WHERE UserID = $1", [
      staffId,
    ]);
  }
});

test("existing tokens cannot access disabled accounts", async () => {
  await pool.query("UPDATE Users SET IsActive = FALSE WHERE UserID = $1", [
    staffId,
  ]);

  try {
    const response = await request("/auth/me", "GET", undefined, staffCookie);

    assert.equal(response.status, 403);
  } finally {
    await pool.query("UPDATE Users SET IsActive = TRUE WHERE UserID = $1", [
      staffId,
    ]);
  }
});

test("permission changes apply to existing tokens", async () => {
  await pool.query(`UPDATE Users SET Role = 'Admin' WHERE UserID = $1`, [
    staffId,
  ]);

  try {
    const response = await request(
      "/auth/register",
      "POST",
      {
        email: `${prefix}-promoted@hospital.lb`,
        password,
        role: "Receptionist",
      },
      staffCookie
    );

    assert.equal(response.status, 201);
  } finally {
    await pool.query(
      `UPDATE Users SET Role = 'Receptionist' WHERE UserID = $1`,
      [staffId]
    );
  }

  const response = await request(
    "/auth/register",
    "POST",
    {
      email: `${prefix}-demoted@hospital.lb`,
      password,
      role: "Admin",
    },
    staffCookie
  );

  assert.equal(response.status, 403);
});

test("logout clears the authentication cookie", async () => {
  const response = await request(
    "/auth/logout",
    "POST",
    undefined,
    adminCookie
  );

  assert.equal(response.status, 204);

  const cookie = response.headers.get("set-cookie");

  assert.ok(cookie);
  assert.match(cookie, /access_token=;/);
  assert.match(cookie, /Expires=/i);

  const profile = await request("/auth/me");

  assert.equal(profile.status, 401);
});
