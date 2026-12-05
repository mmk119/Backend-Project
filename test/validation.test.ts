import { test } from "node:test";
import assert from "node:assert/strict";
import { z } from "zod";
import { HttpError } from "../src/errors/HttpError";
import {
  parseInput,
  parseId,
  paginationSchema,
  emailSchema,
  phoneSchema,
  dateSchema,
  timeSchema,
  orderSchema,
  searchSchema,
  listQuerySchema,
} from "../src/common/schemas";

// General validation

test("Valid input returns parsed data", () => {
  const schema = z.object({
    name: z.string().min(1),
  });

  assert.deepEqual(parseInput(schema, { name: "Ahmad" }), { name: "Ahmad" });
});

test("Invalid input returns HTTP 400", () => {
  const schema = z.object({
    name: z.string(),
  });

  assert.throws(
    () => parseInput(schema, { name: 123 }),
    (error: unknown) => error instanceof HttpError && error.status === 400
  );
});

test("Validation error contains field details", () => {
  const schema = z.object({
    email: z.email(),
  });

  assert.throws(
    () => parseInput(schema, { email: "invalid" }),
    (error: unknown) => {
      assert.ok(error instanceof HttpError);
      assert.equal(error.status, 400);
      assert.equal(error.details?.[0].field, "email");
      return true;
    }
  );
});

// ID validation

test("Valid ID is converted to a number", () => {
  assert.equal(parseId("15"), 15);
});

test("Minimum valid ID is accepted", () => {
  assert.equal(parseId("1"), 1);
});

test("Maximum PostgreSQL integer ID is accepted", () => {
  assert.equal(parseId("2147483647"), 2147483647);
});

const invalidIds = [
  "0",
  "-1",
  "1.5",
  "abc",
  "",
  " ",
  "1e3",
  "2147483648",
  "99999999999999999999",
  "1 OR 1=1",
  null,
  undefined,
  true,
  12,
  ["1", "2"],
];

for (const value of invalidIds) {
  test(`Rejects invalid ID: ${JSON.stringify(value)}`, () => {
    assert.throws(
      () => parseId(value),
      (error: unknown) => error instanceof HttpError && error.status === 400
    );
  });
}

// Pagination validation

test("Pagination uses default values", () => {
  assert.deepEqual(parseInput(paginationSchema, {}), { page: 1, limit: 10 });
});

test("Pagination converts query strings to numbers", () => {
  assert.deepEqual(
    parseInput(paginationSchema, {
      page: "2",
      limit: "20",
    }),
    { page: 2, limit: 20 }
  );
});

test("Maximum allowed pagination values are accepted", () => {
  assert.deepEqual(
    parseInput(paginationSchema, {
      page: "1000000",
      limit: "100",
    }),
    { page: 1000000, limit: 100 }
  );
});

const invalidPagination = [
  { page: "0" },
  { page: "-1" },
  { page: "1.5" },
  { page: "abc" },
  { page: "1000001" },
  { limit: "0" },
  { limit: "101" },
  { limit: "-5" },
  { limit: "1e2" },
  { limit: ["10", "20"] },
];

for (const input of invalidPagination) {
  test(`Rejects invalid pagination: ${JSON.stringify(input)}`, () => {
    assert.throws(
      () => parseInput(paginationSchema, input),
      (error: unknown) => error instanceof HttpError && error.status === 400
    );
  });
}

// Email validation

test("Valid email is accepted", () => {
  assert.equal(
    parseInput(emailSchema, "doctor@hospital.com"),
    "doctor@hospital.com"
  );
});

test("Email whitespace is removed", () => {
  assert.equal(
    parseInput(emailSchema, " doctor@hospital.com "),
    "doctor@hospital.com"
  );
});

test("Invalid email is rejected", () => {
  assert.throws(() => parseInput(emailSchema, "invalid-email"), HttpError);
});

// Phone validation

test("Valid phone number is accepted", () => {
  assert.equal(parseInput(phoneSchema, "+961 70 123456"), "+961 70 123456");
});

test("Phone number with letters is rejected", () => {
  assert.throws(() => parseInput(phoneSchema, "abc123456"), HttpError);
});

test("Phone number with insufficient digits is rejected", () => {
  assert.throws(() => parseInput(phoneSchema, "123   "), HttpError);
});

// Date validation

test("Valid ISO date is accepted", () => {
  assert.equal(parseInput(dateSchema, "2026-12-05"), "2026-12-05");
});

test("Invalid calendar date is rejected", () => {
  assert.throws(() => parseInput(dateSchema, "2026-02-30"), HttpError);
});

test("Invalid date format is rejected", () => {
  assert.throws(() => parseInput(dateSchema, "05/12/2026"), HttpError);
});

// Time validation

test("Valid time is accepted", () => {
  assert.equal(parseInput(timeSchema, "09:30"), "09:30");
});

test("Midnight is accepted", () => {
  assert.equal(parseInput(timeSchema, "00:00"), "00:00");
});

test("Last valid minute is accepted", () => {
  assert.equal(parseInput(timeSchema, "23:59"), "23:59");
});

test("Invalid hour is rejected", () => {
  assert.throws(() => parseInput(timeSchema, "24:00"), HttpError);
});

test("Invalid minute is rejected", () => {
  assert.throws(() => parseInput(timeSchema, "12:60"), HttpError);
});

// Sorting and searching

test("Default sorting order is ascending", () => {
  assert.equal(parseInput(orderSchema, undefined), "asc");
});

test("Descending sorting is accepted", () => {
  assert.equal(parseInput(orderSchema, "desc"), "desc");
});

test("Invalid sorting order is rejected", () => {
  assert.throws(() => parseInput(orderSchema, "invalid"), HttpError);
});

test("SQL injection attempt in sorting order is rejected", () => {
  assert.throws(
    () => parseInput(orderSchema, "asc; DROP TABLE patients;"),
    HttpError
  );
});

test("Search input is trimmed", () => {
  assert.equal(parseInput(searchSchema, "  Ahmad  "), "Ahmad");
});

test("Empty search is rejected", () => {
  assert.throws(() => parseInput(searchSchema, "   "), HttpError);
});

test("Maximum search length is accepted", () => {
  assert.equal(parseInput(searchSchema, "a".repeat(100)), "a".repeat(100));
});

test("Excessive search length is rejected", () => {
  assert.throws(() => parseInput(searchSchema, "a".repeat(101)), HttpError);
});

test("Optional search can be omitted", () => {
  assert.equal(parseInput(searchSchema, undefined), undefined);
});

test("Combined list query returns validated values", () => {
  assert.deepEqual(
    parseInput(listQuerySchema, {
      page: "2",
      limit: "25",
      search: "Ahmad",
      order: "desc",
    }),
    {
      page: 2,
      limit: 25,
      search: "Ahmad",
      order: "desc",
    }
  );
});
