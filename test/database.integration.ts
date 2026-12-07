import { test, after } from "node:test";
import assert from "node:assert/strict";
import { DatabaseError } from "pg";
import { pool } from "../src/db/database";
import { fromDatabaseError } from "../src/errors/pgErrors";

// Close database connections after all tests
after(async () => {
  await pool.end();
});

// Verify real PostgreSQL errors and HTTP mappings
async function expectDatabaseError(
  sql: string,
  code: string,
  status: number,
  constraint?: string,
  expectedMessage?: string
): Promise<void> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    await client.query("SET LOCAL statement_timeout = '5s'");

    await assert.rejects(
      () => client.query(sql),
      (error: unknown) => {
        assert.ok(error instanceof DatabaseError);

        assert.equal(error.code, code);

        if (constraint) {
          assert.equal(error.constraint, constraint);
        }

        const result = fromDatabaseError(error);

        assert.ok(result);
        assert.equal(result.status, status);

        if (expectedMessage !== undefined) {
          assert.equal(result.message, expectedMessage);
        }

        return true;
      }
    );
  } finally {
    try {
      await client.query("ROLLBACK");
    } finally {
      client.release();
    }
  }
}

// ========================================
// DATABASE CONNECTION
// ========================================

test("Real PostgreSQL connection works", async () => {
  const result = await pool.query("SELECT 1 AS value");

  assert.equal(result.rows[0].value, 1);
});

// ========================================
// INVALID DATA TYPES
// ========================================

test("Real invalid integer maps to HTTP 400", async () => {
  await expectDatabaseError("SELECT CAST('invalid' AS INTEGER)", "22P02", 400);
});

test("Real invalid date maps to HTTP 400", async () => {
  await expectDatabaseError("SELECT CAST('2026-02-30' AS DATE)", "22008", 400);
});

test("Real integer overflow maps to HTTP 400", async () => {
  await expectDatabaseError(
    "SELECT CAST(999999999999 AS INTEGER)",
    "22003",
    400
  );
});

// ========================================
// CHECK CONSTRAINTS
// ========================================

test("Real negative doctor fee maps to HTTP 400", async () => {
  await expectDatabaseError(
    `UPDATE doctors
     SET consultationfee = -1
     WHERE doctorid = (
       SELECT MIN(doctorid) FROM doctors
     )`,
    "23514",
    400,
    "doctors_consultationfee_check"
  );
});

test("Real future birth date maps to HTTP 400", async () => {
  await expectDatabaseError(
    `UPDATE patients
     SET dob = CURRENT_DATE + 1
     WHERE patientid = (
       SELECT MIN(patientid) FROM patients
     )`,
    "23514",
    400,
    "patients_dob_check"
  );
});

test("Real invalid schedule time maps to HTTP 400", async () => {
  await expectDatabaseError(
    `UPDATE doctorschedules
     SET endtime = starttime
     WHERE scheduleid = (
       SELECT MIN(scheduleid) FROM doctorschedules
     )`,
    "23514",
    400,
    "doctorschedules_check"
  );
});

// ========================================
// UNIQUE CONSTRAINTS
// ========================================

test("Real duplicate doctor email maps to HTTP 409", async () => {
  await expectDatabaseError(
    `UPDATE doctors
     SET email = (
       SELECT email FROM doctors
       ORDER BY doctorid
       LIMIT 1
     )
     WHERE doctorid = (
       SELECT MAX(doctorid) FROM doctors
     )`,
    "23505",
    409,
    "doctors_email_key"
  );
});

test("Real duplicate appointment maps to HTTP 409", async () => {
  await expectDatabaseError(
    `INSERT INTO appointments
       (patientid, doctorid, appointmentdatetime, reason)
     SELECT patientid, doctorid, appointmentdatetime, reason
     FROM appointments
     LIMIT 1`,
    "23505",
    409
  );
});

// ========================================
// FOREIGN KEY CONSTRAINTS
// ========================================

test("Real missing department maps to HTTP 404", async () => {
  await expectDatabaseError(
    `INSERT INTO doctors
       (fullname, specialization, email, contactnumber, departmentid)
     VALUES
       ('Integration Test', 'Testing', 'integration-fk@example.com', '70000000', -1)`,
    "23503",
    404,
    "doctors_departmentid_fkey"
  );
});

test("Real referenced patient deletion maps to HTTP 409", async () => {
  await expectDatabaseError(
    `DELETE FROM patients
     WHERE patientid = (
       SELECT patientid FROM appointments LIMIT 1
     )`,
    "23503",
    409
  );
});

// ========================================
// REQUIRED FIELDS
// ========================================

test("Real missing required field maps to HTTP 400", async () => {
  await expectDatabaseError(
    `UPDATE doctors
     SET fullname = NULL
     WHERE doctorid = (
       SELECT MIN(doctorid) FROM doctors
     )`,
    "23502",
    400
  );
});

// ========================================
// EXCLUSION CONSTRAINTS
// ========================================

test("Real overlapping schedules map to HTTP 409", async () => {
  await expectDatabaseError(
    `INSERT INTO doctorschedules
       (doctorid, dayofweek, starttime, endtime)
     SELECT doctorid, dayofweek, starttime, endtime
     FROM doctorschedules
     LIMIT 1`,
    "23P01",
    409,
    "doctorschedules_doctorid_dayofweek_timerange_excl"
  );
});

// ========================================
// DATABASE CONCURRENCY
// ========================================

test("20 concurrent database requests succeed", async () => {
  const results = await Promise.all(
    Array.from({ length: 20 }, (_, index) =>
      pool.query("SELECT $1::integer AS value", [index])
    )
  );

  assert.equal(results.length, 20);

  results.forEach((result, index) => {
    assert.equal(result.rows[0].value, index);
  });
});

test("Concurrent parameterized queries preserve their values", async () => {
  const values = ["Ahmad", "Mohammad", "Patient 1", "O'Brien", "' OR 1=1 --"];

  const results = await Promise.all(
    values.map((value) => pool.query("SELECT $1::text AS value", [value]))
  );

  results.forEach((result, index) => {
    assert.equal(result.rows[0].value, values[index]);
  });
});

 // ========================================
 // ADVANCED FOREIGN KEY BUSINESS RULES
 // ========================================

test("Real missing department returns a specific entity message", async () => {
  await expectDatabaseError(
    `INSERT INTO doctors
       (fullname, specialization, email, contactnumber, departmentid)
     VALUES
       ('FK Test Doctor', 'Testing',
        'fk-' || gen_random_uuid()::text || '@example.com',
        '70000000', -1)`,
    "23503",
    404,
    "doctors_departmentid_fkey",
    "Department not found."
  );
});

test("Real head doctor department transfer is rejected", async () => {
  await expectDatabaseError(
    `UPDATE doctors AS d
     SET departmentid = (
       SELECT MIN(departmentid)
       FROM departments
       WHERE departmentid <> d.departmentid
     )
     WHERE d.doctorid = (
       SELECT headdoctorid
       FROM departments
       WHERE headdoctorid IS NOT NULL
       ORDER BY departmentid
       LIMIT 1
     )`,
    "23503",
    409,
    "departments_headdoctorid_departmentid_fkey",
    "Cannot move a head doctor to another department. Remove the head doctor assignment first."
  );
});

test("Real cross-department head doctor assignment is rejected", async () => {
  await expectDatabaseError(
    `UPDATE departments AS dep
     SET headdoctorid = (
       SELECT MIN(d.doctorid)
       FROM doctors AS d
       WHERE d.departmentid <> dep.departmentid
         AND NOT EXISTS (
           SELECT 1 FROM departments AS other
           WHERE other.headdoctorid = d.doctorid
         )
     )
     WHERE dep.departmentid = (
       SELECT MIN(departmentid)
       FROM departments
     )
     AND EXISTS (
       SELECT 1
       FROM doctors AS d
       WHERE d.departmentid <> dep.departmentid
         AND NOT EXISTS (
           SELECT 1 FROM departments AS other
           WHERE other.headdoctorid = d.doctorid
         )
     )`,
    "23503",
    409,
    "departments_headdoctorid_departmentid_fkey",
    "Head doctor must work in this department."
  );
});
