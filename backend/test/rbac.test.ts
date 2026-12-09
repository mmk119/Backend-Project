import assert from "node:assert/strict";
import { test } from "node:test";
import type { Request, Response } from "express";

import { authorize } from "../src/middleware/authorize";
import { HttpError } from "../src/errors/HttpError";
import type { UserRole } from "../src/modules/auth/authRepository";

const roles: UserRole[] = [
  "Admin",
  "Doctor",
  "Nurse",
  "Receptionist",
  "Pharmacist",
];

// Simulate a request without running the database.
function createRequest(role?: UserRole): Request {
  return {
    user: role
      ? {
          id: 1,
          role,
          doctorId: role === "Doctor" ? 1 : null,
          nurseId: role === "Nurse" ? 1 : null,
        }
      : undefined,
  } as Request;
}

function checkAccess(
  role: UserRole | undefined,
  allowedRoles: UserRole[]
): boolean {
  const req = createRequest(role);
  const res = {} as Response;
  let accessGranted = false;

  authorize(...allowedRoles)(req, res, () => {
    accessGranted = true;
  });

  return accessGranted;
}

// Authentication checks

test("unauthenticated requests are rejected with 401", () => {
  assert.throws(
    () => checkAccess(undefined, ["Admin"]),
    (error: unknown) => error instanceof HttpError && error.status === 401
  );
});

test("admin can access an admin-only route", () => {
  assert.equal(checkAccess("Admin", ["Admin"]), true);
});

// Admin-only permissions

for (const role of roles.filter((role) => role !== "Admin")) {
  test(`${role} cannot access admin-only routes`, () => {
    assert.throws(
      () => checkAccess(role, ["Admin"]),
      (error: unknown) => error instanceof HttpError && error.status === 403
    );
  });
}

// Patient creation permissions

for (const role of roles) {
  test(`${role} patient creation permission`, () => {
    const allowed: UserRole[] = ["Admin", "Receptionist"];

    if (allowed.includes(role)) {
      assert.equal(checkAccess(role, allowed), true);
    } else {
      assert.throws(
        () => checkAccess(role, allowed),
        (error: unknown) => error instanceof HttpError && error.status === 403
      );
    }
  });
}

// Medical record creation permissions

for (const role of roles) {
  test(`${role} medical record creation permission`, () => {
    const allowed: UserRole[] = ["Admin", "Doctor"];

    if (allowed.includes(role)) {
      assert.equal(checkAccess(role, allowed), true);
    } else {
      assert.throws(
        () => checkAccess(role, allowed),
        (error: unknown) => error instanceof HttpError && error.status === 403
      );
    }
  });
}

// Prescription reading permissions

for (const role of roles) {
  test(`${role} prescription reading permission`, () => {
    const allowed: UserRole[] = ["Admin", "Doctor", "Nurse", "Pharmacist"];

    if (allowed.includes(role)) {
      assert.equal(checkAccess(role, allowed), true);
    } else {
      assert.throws(
        () => checkAccess(role, allowed),
        (error: unknown) => error instanceof HttpError && error.status === 403
      );
    }
  });
}

// Additional security checks

test("an empty role allowlist denies access", () => {
  assert.throws(
    () => checkAccess("Admin", []),
    (error: unknown) => error instanceof HttpError && error.status === 403
  );
});

test("forbidden access returns a clear error message", () => {
  assert.throws(
    () => checkAccess("Doctor", ["Admin"]),
    (error: unknown) =>
      error instanceof HttpError &&
      error.status === 403 &&
      error.message === "You do not have permission to perform this action."
  );
});
