import { test } from "node:test";
import assert from "node:assert/strict";
import { HttpError } from "../src/errors/HttpError";
import { DatabaseError } from "pg";
import { fromDatabaseError } from "../src/errors/pgErrors";
test("HttpError stores the correct status and message", () => {
  const error = new HttpError(404, "Patient not found.");

  assert.equal(error.status, 404);
  assert.equal(error.message, "Patient not found.");
});

test("HttpError extends the native Error class", () => {
  const error = new HttpError(400, "Invalid request.");

  assert.ok(error instanceof Error);
  assert.ok(error instanceof HttpError);
});

test("HttpError stores validation details", () => {
  const details = [
    {
      field: "email",
      message: "Invalid email address.",
    },
  ];

  const error = new HttpError(400, "Validation failed.", details);

  assert.deepEqual(error.details, details);
});

test("HttpError supports errors without details", () => {
  const error = new HttpError(403, "Access denied.");

  assert.equal(error.details, undefined);
});
// Create a simulated PostgreSQL error
function createPgError(code: string, constraint?: string): DatabaseError {
  const error = new DatabaseError("Database error", 0, "error");

  error.code = code;
  error.constraint = constraint;

  return error;
}

test("Duplicate database record returns 409", () => {
  const error = createPgError("23505");

  const result = fromDatabaseError(error);

  assert.equal(result?.status, 409);
});

test("Duplicate doctor email returns 409", () => {
  const error = createPgError("23505", "doctors_email_key");

  const result = fromDatabaseError(error);

  assert.equal(result?.status, 409);
});

test("Check constraint violation returns 400", () => {
  const error = createPgError("23514");

  assert.equal(fromDatabaseError(error)?.status, 400);
});

test("Missing required database value returns 400", () => {
  const error = createPgError("23502");

  assert.equal(fromDatabaseError(error)?.status, 400);
});

test("Invalid database input returns 400", () => {
  const error = createPgError("22P02");

  assert.equal(fromDatabaseError(error)?.status, 400);
});

test("Invalid date format returns 400", () => {
  const error = createPgError("22007");

  assert.equal(fromDatabaseError(error)?.status, 400);
});

test("Numeric value out of range returns 400", () => {
  const error = createPgError("22003");

  assert.equal(fromDatabaseError(error)?.status, 400);
});

test("Overlapping doctor schedule returns 409", () => {
  const error = createPgError("23P01");

  assert.equal(fromDatabaseError(error)?.status, 409);
});

test("Unknown PostgreSQL error is not exposed", () => {
  const error = createPgError("XX000");

  assert.equal(fromDatabaseError(error), null);
});

test("Regular JavaScript error is not a database error", () => {
  const error = new Error("Unexpected error");

  assert.equal(fromDatabaseError(error), null);
});

test("Null is not a database error", () => {
  assert.equal(fromDatabaseError(null), null);
});
test("Missing referenced record returns 404", () => {
  const error = createPgError("23503");

  error.detail = 'Key (doctorid)=(999) is not present in table "doctors".';

  assert.equal(fromDatabaseError(error)?.status, 404);
});

test("Deleting a referenced record returns 409", () => {
  const error = createPgError("23503");

  error.detail =
    'Key (patientid)=(1) is still referenced from table "appointments".';

  assert.equal(fromDatabaseError(error)?.status, 409);
});

test("Foreign key violation without details returns 409", () => {
  const error = createPgError("23503");

  assert.equal(fromDatabaseError(error)?.status, 409);
});

test("Double doctor booking returns 409", () => {
  const error = createPgError(
    "23505",
    "appointments_doctorid_appointmentdatetime_key"
  );

  assert.equal(fromDatabaseError(error)?.status, 409);
});

test("Double patient booking returns 409", () => {
  const error = createPgError(
    "23505",
    "appointments_patientid_appointmentdatetime_key"
  );

  assert.equal(fromDatabaseError(error)?.status, 409);
});

test("Duplicate medical record returns 409", () => {
  const error = createPgError("23505", "medicalrecords_appointmentid_key");

  assert.equal(fromDatabaseError(error)?.status, 409);
});

test("Invalid consultation fee returns 400", () => {
  const error = createPgError("23514", "doctors_consultationfee_check");

  assert.equal(fromDatabaseError(error)?.status, 400);
});

test("Database error does not expose raw error details", () => {
  const error = createPgError("23505");

  error.detail = "Sensitive patient information";

  const result = fromDatabaseError(error);

  assert.ok(result instanceof HttpError);
  assert.ok(!result.message.includes(error.detail));
});

test("Fake database error object is rejected", () => {
  const error = {
    code: "23505",
    message: "Fake database error",
  };

  assert.equal(fromDatabaseError(error), null);
});
