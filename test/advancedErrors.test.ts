import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseError } from "pg";

import { HttpError } from "../src/errors/HttpError";
import { fromDatabaseError } from "../src/errors/pgErrors";
import {
  redactSensitiveData,
  serializeError,
} from "../src/utils/errorLogger";

function createDatabaseError(
  code: string,
  constraint: string,
  detail?: string
): DatabaseError {
  const error = new DatabaseError("Database failure", 0, "error");

  error.code = code;
  error.constraint = constraint;
  error.detail = detail;

  return error;
}

const foreignKeys = [
  ["doctors_departmentid_fkey", "Department"],
  ["nurses_departmentid_fkey", "Department"],
  ["doctorschedules_doctorid_fkey", "Doctor"],
  ["inventory_supplierid_fkey", "Supplier"],
  ["appointments_doctorid_fkey", "Doctor"],
  ["appointments_patientid_fkey", "Patient"],
  ["medicalrecords_appointmentid_fkey", "Appointment"],
  ["prescriptions_recordid_fkey", "Medical record"],
  ["rooms_departmentid_fkey", "Department"],
  ["beds_roomid_fkey", "Room"],
  ["admissions_bedid_fkey", "Bed"],
  ["admissions_doctorid_fkey", "Doctor"],
  ["admissions_patientid_fkey", "Patient"],
  ["users_doctorid_fkey", "Doctor"],
  ["users_nurseid_fkey", "Nurse"],
  ["fk_refresh_token_user", "User"],
] as const;

for (const [constraint, entity] of foreignKeys) {
  test(`Missing ${entity}: ${constraint}`, () => {
    const error = createDatabaseError(
      "23503",
      constraint,
      "Key is not present in the referenced table."
    );

    const result = fromDatabaseError(error);

    assert.equal(result?.status, 404);
    assert.equal(result?.message, `${entity} not found.`);
  });
}

test("Head doctor must belong to the same department", () => {
  const error = createDatabaseError(
    "23503",
    "departments_headdoctorid_departmentid_fkey",
    "Key is not present in table doctors."
  );

  const result = fromDatabaseError(error);

  assert.equal(result?.status, 409);
  assert.equal(
    result?.message,
    "Head doctor must work in this department."
  );
});

test("Moving an assigned head doctor returns a specific error", () => {
  const error = createDatabaseError(
    "23503",
    "departments_headdoctorid_departmentid_fkey",
    "Key is still referenced from table departments."
  );

  const result = fromDatabaseError(error);

  assert.equal(result?.status, 409);
  assert.match(result?.message ?? "", /Cannot move a head doctor/);
});

test("Invalid medicine relationship returns a business error", () => {
  const error = createDatabaseError(
    "23503",
    "prescriptions_itemid_itemcategory_fkey",
    "Key is not present in table inventory."
  );

  const result = fromDatabaseError(error);

  assert.equal(result?.status, 409);
  assert.equal(
    result?.message,
    "Only medicines from the inventory can be prescribed."
  );
});

test("Unknown foreign keys use a safe fallback", () => {
  const error = createDatabaseError(
    "23503",
    "unknown_constraint",
    "Key is not present."
  );

  const result = fromDatabaseError(error);

  assert.equal(result?.status, 404);
  assert.equal(result?.message, "Related record not found.");
});

test("Referenced records preserve HTTP 409", () => {
  const error = createDatabaseError(
    "23503",
    "appointments_patientid_fkey",
    "Key is still referenced."
  );

  assert.equal(fromDatabaseError(error)?.status, 409);
});

for (const constraint of [
  "__proto__",
  "constructor",
  "toString",
  "hasOwnProperty",
]) {
  test(`Unsafe unique constraint key: ${constraint}`, () => {
    const error = createDatabaseError("23505", constraint);

    assert.equal(
      fromDatabaseError(error)?.message,
      "Record already exists."
    );
  });

  test(`Unsafe check constraint key: ${constraint}`, () => {
    const error = createDatabaseError("23514", constraint);

    assert.equal(
      fromDatabaseError(error)?.message,
      "Invalid value."
    );
  });
}

test("HttpError has a meaningful error name", () => {
  const error = new HttpError(400, "Invalid input.");

  assert.equal(error.name, "HttpError");
  assert.ok(error instanceof Error);
  assert.equal(error.status, 400);
});

const sensitiveValues = [
  ["password=TestPassword123", "TestPassword123"],
  ["passwordHash=privateHash", "privateHash"],
  ["Authorization: Bearer privateToken", "privateToken"],
  ["Cookie: access_token=privateCookie", "privateCookie"],
  ["refresh_token=privateRefresh", "privateRefresh"],
  ["jwtSecret=privateSecret", "privateSecret"],
  ["apiKey=privateApiKey", "privateApiKey"],
  ["Email: patient@example.com", "patient@example.com"],
  ["postgresql://admin:privateDbPassword@localhost/db", "privateDbPassword"],
  ["Bearer anotherPrivateToken", "anotherPrivateToken"],
  ["eyJhbGciOiJIUzI1NiJ9.payload.signature", "payload.signature"],
  ["a".repeat(64), "a".repeat(64)],
] as const;

for (const [input, secret] of sensitiveValues) {
  test(`Redaction case ${sensitiveValues.findIndex(
    (entry) => entry[0] === input
  ) + 1}`, () => {
    assert.ok(!redactSensitiveData(input).includes(secret));
  });
}

test("Logger preserves stack frames", () => {
  const result = serializeError(new Error("Test failure"));

  assert.equal(result.name, "Error");
  assert.ok(result.stack?.includes("at "));
});

test("Logger handles nested error causes", () => {
  const cause = new Error("Original failure");
  const error = new Error("Service failure");

  Object.assign(error, { cause });

  const result = serializeError(error);

  assert.equal(result.cause?.name, "Error");
});

test("Logger protects against circular causes", () => {
  const error = new Error("Circular failure");

  Object.assign(error, { cause: error });

  const result = serializeError(error);

  assert.equal(result.cause?.name, "TruncatedError");
});

test("Logger limits nested cause depth", () => {
  let error = new Error("Root");

  for (let i = 0; i < 10; i++) {
    const parent = new Error("Nested failure");
    Object.assign(parent, { cause: error });
    error = parent;
  }

  const result = serializeError(error);

  assert.match(JSON.stringify(result), /TruncatedError/);
});

test("Logger handles non-Error values safely", () => {
  const result = serializeError({
    password: "never-log-this",
  });

  assert.equal(result.name, "UnknownError");
  assert.ok(!JSON.stringify(result).includes("never-log-this"));
});

test("Logger hides raw PostgreSQL details", () => {
  const error = createDatabaseError(
    "XX000",
    "unknown",
    "Confidential patient information"
  );

  const result = serializeError(error);

  assert.equal(result.code, "XX000");
  assert.equal(result.message, "Unexpected database error.");
  assert.ok(
    !JSON.stringify(result).includes(
      "Confidential patient information"
    )
  );
});

test("Logger limits excessively long messages", () => {
  const result = serializeError(new Error("x".repeat(10000)));

  assert.ok(result.message.length <= 2000);
});

test("Production logger hides arbitrary application messages", () => {
  const previous = process.env.NODE_ENV;

  try {
    process.env.NODE_ENV = "production";

    const result = serializeError(
      new Error("Confidential medical information")
    );

    assert.equal(
      result.message,
      "Unexpected application error."
    );

    assert.ok(
      !JSON.stringify(result).includes(
        "Confidential medical information"
      )
    );
  } finally {
    if (previous === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = previous;
    }
  }
});