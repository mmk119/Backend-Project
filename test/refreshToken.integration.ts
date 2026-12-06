import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";

import jwt from "jsonwebtoken";

import { app } from "../src/app";
import { pool } from "../src/db/database";
import { env } from "../src/config/env";
import { hashPassword } from "../src/utils/password";
import { hashRefreshToken } from "../src/utils/refreshToken";

let server: Server | undefined;
let baseUrl: string;
let userId: number | undefined;

const email = `refresh-test-${randomUUID()}@hospital.lb`;
const password = "RefreshTest123!";

before(async () => {
  assert.notEqual(env.nodeEnv, "production");

  assert.ok(
    ["localhost", "127.0.0.1", "::1"].includes(env.db.host),
    "Integration tests require a local database."
  );

  const passwordHash = await hashPassword(password);

  const { rows } = await pool.query<{ id: number }>(
    `INSERT INTO Users (Email, PasswordHash, Role)
     VALUES ($1, $2, 'Receptionist')
     RETURNING UserID AS "id"`,
    [email, passwordHash]
  );

  userId = rows[0].id;

  server = app.listen(0, "127.0.0.1");

  await new Promise<void>((resolve, reject) => {
    server!.once("listening", resolve);
    server!.once("error", reject);
  });

  const address = server.address() as AddressInfo;

  baseUrl = `http://127.0.0.1:${address.port}/api/auth`;
});

after(async () => {
  try {
    if (userId !== undefined) {
      await pool.query("DELETE FROM Users WHERE UserID = $1 AND Email = $2", [
        userId,
        email,
      ]);
    }
  } finally {
    if (server) {
      await new Promise<void>((resolve) => {
        server!.close(() => resolve());
        server!.closeAllConnections();
      });
    }

    await pool.end();
  }
});

function readCookie(response: Response, name: string): string {
  const cookie = response.headers
    .getSetCookie()
    .find((value) => value.startsWith(`${name}=`));

  assert.ok(cookie, `${name} cookie is missing.`);

  return cookie.split(";")[0];
}

function tokenValue(cookie: string): string {
  return cookie.slice(cookie.indexOf("=") + 1);
}

async function request(
  path: string,
  method = "POST",
  cookie?: string,
  body?: unknown
): Promise<Response> {
  const headers: Record<string, string> = {};

  if (cookie) {
    headers.Cookie = cookie;
  }

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  return fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function login() {
  const response = await request("/login", "POST", undefined, {
    email,
    password,
  });

  assert.equal(response.status, 200);

  return {
    response,
    access: readCookie(response, "access_token"),
    refresh: readCookie(response, "refresh_token"),
  };
}

// Cookie security

test("login returns access and refresh cookies", async () => {
  const session = await login();

  assert.ok(session.access);
  assert.ok(session.refresh);
});

test("refresh cookie has correct security attributes", async () => {
  const { response } = await login();

  const cookie = response.headers
    .getSetCookie()
    .find((value) => value.startsWith("refresh_token="));

  assert.ok(cookie);
  assert.match(cookie, /HttpOnly/i);
  assert.match(cookie, /SameSite=Strict/i);
  assert.match(cookie, /Path=\/api\/auth(?:;|$)/i);
  assert.match(cookie, /Expires=/i);
});

test("login response does not expose tokens or passwords", async () => {
  const { response } = await login();

  const body = await response.json();

  for (const field of ["token", "refreshToken", "password", "passwordHash"]) {
    assert.equal(field in body, false);
    assert.equal(field in body.data, false);
  }
});

// Database storage

test("refresh token is stored as a SHA-256 hash", async () => {
  const session = await login();
  const token = tokenValue(session.refresh);

  const { rows } = await pool.query(
    `SELECT TokenHash AS "tokenHash"
     FROM RefreshTokens
     WHERE UserID = $1 AND TokenHash = $2`,
    [userId, hashRefreshToken(token)]
  );

  assert.equal(rows.length, 1);
  assert.equal(rows[0].tokenHash, hashRefreshToken(token));
  assert.notEqual(rows[0].tokenHash, token);
});

// Refresh endpoint

test("valid refresh token works without access token", async () => {
  const session = await login();

  const response = await request("/refresh", "POST", session.refresh);

  assert.equal(response.status, 200);

  const access = readCookie(response, "access_token");

  const profile = await request("/me", "GET", access);

  assert.equal(profile.status, 200);
});

test("expired access token can be refreshed", async () => {
  const session = await login();

  const expiredToken = jwt.sign({}, env.jwtSecret, {
    subject: String(userId),
    algorithm: "HS256",
    expiresIn: -60,
  });

  const expiredAccess = `access_token=${expiredToken}`;

  const profile = await request("/me", "GET", expiredAccess);

  assert.equal(profile.status, 401);

  const response = await request(
    "/refresh",
    "POST",
    `${expiredAccess}; ${session.refresh}`
  );

  assert.equal(response.status, 200);

  const newAccess = readCookie(response, "access_token");

  const newProfile = await request("/me", "GET", newAccess);

  assert.equal(newProfile.status, 200);
});

test("missing refresh token returns 401", async () => {
  const response = await request("/refresh");

  assert.equal(response.status, 401);
});

test("invalid refresh token returns 401", async () => {
  const response = await request("/refresh", "POST", "refresh_token=invalid");

  assert.equal(response.status, 401);
});

test("unknown refresh token returns 401", async () => {
  const response = await request(
    "/refresh",
    "POST",
    `refresh_token=${"a".repeat(64)}`
  );

  assert.equal(response.status, 401);
});

// Rotation and replay

test("refresh token is rotated after successful refresh", async () => {
  const session = await login();

  const response = await request("/refresh", "POST", session.refresh);

  assert.equal(response.status, 200);

  const newRefresh = readCookie(response, "refresh_token");

  assert.notEqual(newRefresh, session.refresh);
});

test("old refresh token cannot be reused", async () => {
  const session = await login();

  const first = await request("/refresh", "POST", session.refresh);

  assert.equal(first.status, 200);

  const second = await request("/refresh", "POST", session.refresh);

  assert.equal(second.status, 401);
});

test("concurrent refresh requests succeed only once", async () => {
  const session = await login();

  const responses = await Promise.all([
    request("/refresh", "POST", session.refresh),
    request("/refresh", "POST", session.refresh),
  ]);

  const statuses = responses
    .map((response) => response.status)
    .sort((a, b) => a - b);

  assert.deepEqual(statuses, [200, 401]);
});

test("rotation preserves original session expiration", async () => {
  const session = await login();

  const oldHash = hashRefreshToken(tokenValue(session.refresh));

  const before = await pool.query<{ expiresAt: Date }>(
    `SELECT ExpiresAt AS "expiresAt"
     FROM RefreshTokens WHERE TokenHash = $1`,
    [oldHash]
  );

  assert.equal(before.rows.length, 1);

  const response = await request("/refresh", "POST", session.refresh);

  assert.equal(response.status, 200);

  const newCookie = readCookie(response, "refresh_token");

  const newHash = hashRefreshToken(tokenValue(newCookie));

  const after = await pool.query<{ expiresAt: Date }>(
    `SELECT ExpiresAt AS "expiresAt"
     FROM RefreshTokens WHERE TokenHash = $1`,
    [newHash]
  );

  assert.equal(after.rows.length, 1);

  assert.equal(
    before.rows[0].expiresAt.getTime(),
    after.rows[0].expiresAt.getTime()
  );
});

// Expiration and revocation

test("expired refresh token is rejected", async () => {
  const session = await login();

  await pool.query(
    `UPDATE RefreshTokens
     SET CreatedAt = CURRENT_TIMESTAMP - INTERVAL '2 days',
         ExpiresAt = CURRENT_TIMESTAMP - INTERVAL '1 day'
     WHERE TokenHash = $1 AND UserID = $2`,
    [hashRefreshToken(tokenValue(session.refresh)), userId]
  );

  const response = await request("/refresh", "POST", session.refresh);

  assert.equal(response.status, 401);
});

test("disabled account cannot refresh its session", async () => {
  const session = await login();

  await pool.query("UPDATE Users SET IsActive = FALSE WHERE UserID = $1", [
    userId,
  ]);

  try {
    const response = await request("/refresh", "POST", session.refresh);

    assert.equal(response.status, 401);
  } finally {
    await pool.query("UPDATE Users SET IsActive = TRUE WHERE UserID = $1", [
      userId,
    ]);
  }
});

test("logout revokes refresh session and clears both cookies", async () => {
  const session = await login();

  const response = await request(
    "/logout",
    "POST",
    `${session.access}; ${session.refresh}`
  );

  assert.equal(response.status, 204);

  const cookies = response.headers.getSetCookie();

  assert.ok(cookies.some((cookie) => cookie.startsWith("access_token=;")));

  assert.ok(cookies.some((cookie) => cookie.startsWith("refresh_token=;")));

  const { rows } = await pool.query(
    `SELECT RevokedAt AS "revokedAt"
     FROM RefreshTokens WHERE TokenHash = $1`,
    [hashRefreshToken(tokenValue(session.refresh))]
  );

  assert.equal(rows.length, 1);
  assert.ok(rows[0].revokedAt);
});

test("refresh token cannot be used after logout", async () => {
  const session = await login();

  const logout = await request("/logout", "POST", session.refresh);

  assert.equal(logout.status, 204);

  const refresh = await request("/refresh", "POST", session.refresh);

  assert.equal(refresh.status, 401);
});

test("logging out one session does not revoke another session", async () => {
  const first = await login();
  const second = await login();

  const logout = await request("/logout", "POST", first.refresh);

  assert.equal(logout.status, 204);

  const refresh = await request("/refresh", "POST", second.refresh);

  assert.equal(refresh.status, 200);
});
