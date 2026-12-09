import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import express from "express";
import cookieParser from "cookie-parser";
import type { AddressInfo } from "node:net";

import { authRoutes } from "../src/modules/auth/authRoutes";
import { authService } from "../src/modules/auth/authService";
import { errorHandler } from "../src/middleware/errorHandler";
import { generateToken } from "../src/utils/jwt";
import type { UserRow } from "../src/modules/auth/authRepository";

const user: UserRow = {
  id: 5,
  email: "audit-test@example.com",
  role: "Receptionist",
  doctorId: null,
  nurseId: null,
  isActive: true,
  createdAt: new Date().toISOString(),
};

const session = {
  user,
  token: "test-access-token",
  refreshToken: "a".repeat(64),
  expiresAt: new Date(Date.now() + 60000),
};

const scenarios = [
  ["POST", "/login", "auth.login", 200],
  ["POST", "/refresh", "auth.refresh", 200],
  ["POST", "/refresh", "auth.refresh", 401],
  ["POST", "/logout", "auth.logout", 204],
  ["POST", "/register", "auth.register", 401],
  ["POST", "/register", "auth.register", 403],
  ["POST", "/register", "auth.register", 201],
  ["GET", "/me", "auth.profile", 401],
  ["GET", "/me", "auth.profile", 200],
] as const;

for (const [method, path, event, status] of scenarios) {
  test(`${event} records real HTTP ${status}`, async (t) => {
    const logger = t.mock.method(console, "info", () => {});

    t.mock.method(authService, "login", async () => session);
    t.mock.method(authService, "refresh", async () => session);
    t.mock.method(authService, "logout", async () => {});
    t.mock.method(authService, "register", async () => user);

    t.mock.method(authService, "getCurrentUser", async () => ({
      ...user,
      id: 1,
      role: status === 201 ? "Admin" : "Receptionist",
    }));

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

    try {
      await once(server, "listening");

      const port = (server.address() as AddressInfo).port;
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };

      if (path === "/refresh" && status === 200) {
        headers.Cookie = `refresh_token=${session.refreshToken}`;
      }

      if (
        (path === "/register" && status !== 401) ||
        (path === "/me" && status === 200)
      ) {
        headers.Cookie = `access_token=${generateToken(1)}`;
      }

      const response = await fetch(
        `http://127.0.0.1:${port}/api/auth${path}`,
        {
          method,
          headers,
          body: method === "POST"
            ? JSON.stringify({
                email: user.email,
                password: "private-test-password",
              })
            : undefined,
        }
      );

      await response.text();

      assert.equal(response.status, status);
      assert.equal(logger.mock.calls.length, 1);

      const output = String(
        logger.mock.calls[0].arguments[0]
      );

      const entry = JSON.parse(output);

      assert.equal(entry.category, "security_audit");
      assert.equal(entry.event, event);
      assert.equal(entry.status, status);

      assert.equal(
        entry.requestId,
        response.headers.get("X-Request-ID")
      );

      assert.equal(
        entry.outcome,
        status < 300 ? "success" : "rejected"
      );

      if (
        status < 300 &&
        ["/login", "/refresh", "/register"].includes(path)
      ) {
        assert.equal(entry.subjectUserId, 5);
      }

      if (path === "/register" && status === 201) {
        assert.equal(entry.actorUserId, 1);
      }

      for (const secret of [
        user.email,
        "private-test-password",
        session.token,
        session.refreshToken,
      ]) {
        assert.ok(!output.includes(secret));
      }
    } finally {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => {
          if (error) reject(error);
          else resolve();
        });
      });
    }
  });
}