import { test } from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import type { Request, Response } from "express";

import {
  auditOutcome,
  safeUserId,
  logAuditEvent,
} from "../src/utils/auditLogger";

import { auditAuth } from "../src/middleware/auditAuth";

const outcomes = [
  [200, "success"],
  [201, "success"],
  [204, "success"],
  [400, "rejected"],
  [401, "rejected"],
  [403, "rejected"],
  [404, "rejected"],
  [409, "rejected"],
  [429, "rejected"],
  [500, "failed"],
  [503, "failed"],
] as const;

for (const [status, expected] of outcomes) {
  test(`Audit outcome for HTTP ${status}`, () => {
    assert.equal(auditOutcome(status), expected);
  });
}

const invalidIds = [
  null,
  undefined,
  0,
  -1,
  1.5,
  "123",
  true,
  {},
  NaN,
  Infinity,
  2147483648,
];

for (const [index, value] of invalidIds.entries()) {
  test(`Reject invalid audit user ID ${index + 1}`, () => {
    assert.equal(safeUserId(value), undefined);
  });
}

test("Audit accepts valid user IDs", () => {
  assert.equal(safeUserId(1), 1);
  assert.equal(safeUserId(2147483647), 2147483647);
});

test("Audit logger produces structured JSON", (t) => {
  const logger = t.mock.method(console, "info", () => {});

  logAuditEvent({
    event: "auth.login",
    requestId: "test-request",
    subjectUserId: 5,
    status: 200,
  });

  assert.equal(logger.mock.calls.length, 1);

  const entry = JSON.parse(
    String(logger.mock.calls[0].arguments[0])
  );

  assert.equal(entry.category, "security_audit");
  assert.equal(entry.event, "auth.login");
  assert.equal(entry.outcome, "success");
  assert.equal(entry.subjectUserId, 5);
  assert.equal(entry.requestId, "test-request");
  assert.equal(entry.status, 200);
  assert.ok(Number.isFinite(Date.parse(entry.timestamp)));
});

test("Audit logger records rejected authentication", (t) => {
  const logger = t.mock.method(console, "info", () => {});

  logAuditEvent({
    event: "auth.login",
    status: 401,
  });

  const entry = JSON.parse(
    String(logger.mock.calls[0].arguments[0])
  );

  assert.equal(entry.outcome, "rejected");
  assert.equal(entry.level, "warn");
  assert.equal(entry.subjectUserId, undefined);
});

test("Audit logger omits invalid user identifiers", (t) => {
  const logger = t.mock.method(console, "info", () => {});

  logAuditEvent({
    event: "auth.login",
    actorUserId: -1,
    subjectUserId: 0,
    status: 401,
  });

  const entry = JSON.parse(
    String(logger.mock.calls[0].arguments[0])
  );

  assert.equal(entry.actorUserId, undefined);
  assert.equal(entry.subjectUserId, undefined);
});

function createResponse(status: number) {
  return Object.assign(new EventEmitter(), {
    statusCode: status,
    locals: {},
    getHeader: () => "audit-request-id",
  });
}

test("Audit middleware does not delay request processing", (t) => {
  const logger = t.mock.method(console, "info", () => {});
  const response = createResponse(200);
  let called = false;

  auditAuth("auth.login")(
    {} as Request,
    response as unknown as Response,
    () => {
      called = true;
    }
  );

  assert.equal(called, true);
  assert.equal(logger.mock.calls.length, 0);

  response.emit("finish");

  assert.equal(logger.mock.calls.length, 1);
});

test("Audit middleware records the final response status", (t) => {
  const logger = t.mock.method(console, "info", () => {});
  const response = createResponse(200);

  auditAuth("auth.login")(
    {} as Request,
    response as unknown as Response,
    () => {}
  );

  response.statusCode = 401;
  response.emit("finish");

  const entry = JSON.parse(
    String(logger.mock.calls[0].arguments[0])
  );

  assert.equal(entry.status, 401);
  assert.equal(entry.outcome, "rejected");
});

test("Audit middleware records only one event per response", (t) => {
  const logger = t.mock.method(console, "info", () => {});
  const response = createResponse(200);

  auditAuth("auth.login")(
    {} as Request,
    response as unknown as Response,
    () => {}
  );

  response.emit("finish");
  response.emit("finish");

  assert.equal(logger.mock.calls.length, 1);
});

test("Audit middleware excludes sensitive request data", (t) => {
  const logger = t.mock.method(console, "info", () => {});
  const response = createResponse(401);

  const request = {
    body: {
      email: "private@example.com",
      password: "private-password",
    },
    headers: {
      authorization: "Bearer private-token",
      cookie: "private-cookie",
    },
  };

  auditAuth("auth.login")(
    request as unknown as Request,
    response as unknown as Response,
    () => {}
  );

  response.emit("finish");

  const output = String(logger.mock.calls[0].arguments[0]);

  for (const secret of [
    "private@example.com",
    "private-password",
    "private-token",
    "private-cookie",
  ]) {
    assert.ok(!output.includes(secret));
  }
});

test("Registration audit distinguishes actor and subject", (t) => {
  const logger = t.mock.method(console, "info", () => {});

  const response = createResponse(201);

  Object.assign(response.locals, {
    auditSubjectUserId: 20,
  });

  const request = {
    user: {
      id: 1,
      role: "Admin",
    },
  };

  auditAuth("auth.register")(
    request as unknown as Request,
    response as unknown as Response,
    () => {}
  );

  response.emit("finish");

  const entry = JSON.parse(
    String(logger.mock.calls[0].arguments[0])
  );

  assert.equal(entry.actorUserId, 1);
  assert.equal(entry.subjectUserId, 20);
  assert.equal(entry.event, "auth.register");
  assert.equal(entry.status, 201);
});

test("Audit captures authentication identity assigned later", (t) => {
  const logger = t.mock.method(console, "info", () => {});
  const response = createResponse(200);
  const request = {} as Request;

  auditAuth("auth.profile")(
    request,
    response as unknown as Response,
    () => {
      request.user = {
        id: 5,
        role: "Admin",
        doctorId: null,
        nurseId: null,
      };
    }
  );

  response.emit("finish");

  const entry = JSON.parse(
    String(logger.mock.calls[0].arguments[0])
  );

  assert.equal(entry.actorUserId, 5);
});

test("Audit sink failure does not crash the response", (t) => {
  t.mock.method(console, "info", () => {
    throw new Error("Logging unavailable");
  });

  const warning = t.mock.method(console, "warn", () => {});
  const response = createResponse(200);

  auditAuth("auth.logout")(
    {} as Request,
    response as unknown as Response,
    () => {}
  );

  assert.doesNotThrow(() => response.emit("finish"));
  assert.equal(warning.mock.calls.length, 1);
});