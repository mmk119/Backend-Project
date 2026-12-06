import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import express from "express";
import cookieParser from "cookie-parser";
import type { AddressInfo } from "node:net";

import { authRoutes } from "../src/modules/auth/authRoutes";
import { authService } from "../src/modules/auth/authService";
import { errorHandler } from "../src/middleware/errorHandler";
import { HttpError } from "../src/errors/HttpError";

const app = express();

app.use((_req, res, next) => {
  res.setHeader("X-Request-ID", randomUUID());
  next();
});

app.use(express.json());
app.use(cookieParser());
app.use("/api/auth", authRoutes);
app.use(errorHandler);

const server = app.listen(0, "127.0.0.1");

let baseUrl: string;

before(async () => {
  if (!server.listening) {
    await once(server, "listening");
  }

  const port = (server.address() as AddressInfo).port;

  baseUrl = `http://127.0.0.1:${port}/api/auth`;
});

after(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => {
      if (error) reject(error);
      else resolve();
    });
  });
});

async function send(path: string, method = "POST") {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
    },
    body: method === "POST" ? "{}" : undefined,
  });

  const body = await response.text();

  return {
    status: response.status,
    headers: response.headers,
    body,
  };
}

test("Real login route blocks the eleventh failed request", async (t) => {
  t.mock.method(console, "info", () => {});

  const login = t.mock.method(
    authService,
    "login",
    async () => {
      throw new HttpError(401, "Invalid credentials.");
    }
  );

  for (let i = 0; i < 10; i++) {
    const response = await send("/login");

    assert.equal(response.status, 401);
  }

  const blocked = await send("/login");

  assert.equal(blocked.status, 429);
  assert.ok(blocked.headers.has("Retry-After"));
  assert.equal(login.mock.calls.length, 10);

  assert.equal(
    JSON.parse(blocked.body).error,
    "Too many requests. Please try again later."
  );
});

test("Real register route blocks request 21", async (t) => {
  t.mock.method(console, "info", () => {});

  for (let i = 0; i < 20; i++) {
    assert.equal((await send("/register")).status, 401);
  }

  assert.equal((await send("/register")).status, 429);
});

test("Real refresh route blocks request 61", async (t) => {
  t.mock.method(console, "info", () => {});

  for (let i = 0; i < 60; i++) {
    assert.equal((await send("/refresh")).status, 401);
  }

  assert.equal((await send("/refresh")).status, 429);
});

test("Logout remains available after auth limits are exceeded", async (t) => {
  t.mock.method(console, "info", () => {});

  t.mock.method(authService, "logout", async () => {});

  for (let i = 0; i < 3; i++) {
    const response = await send("/logout");

    assert.equal(response.status, 204);
    assert.equal(response.headers.has("RateLimit"), false);
  }
});

test("Profile route preserves its authentication behavior", async (t) => {
  t.mock.method(console, "info", () => {});

  const response = await send("/me", "GET");

  assert.equal(response.status, 401);
  assert.equal(response.headers.has("RateLimit"), false);
});