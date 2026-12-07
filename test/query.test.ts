import { test } from "node:test";
import assert from "node:assert/strict";
import { HttpError } from "../src/errors/HttpError";
import { getSortColumn, getSearchValue } from "../src/utils/query";

// Allowed database columns
const allowedColumns = {
  id: "patientid",
  name: "fullname",
  date: "dob",
};

// Sorting tests

test("Valid ID sorting returns the database column", () => {
  assert.equal(getSortColumn("id", allowedColumns), "patientid");
});

test("Valid name sorting returns the database column", () => {
  assert.equal(getSortColumn("name", allowedColumns), "fullname");
});

test("Valid date sorting returns the database column", () => {
  assert.equal(getSortColumn("date", allowedColumns), "dob");
});

// Invalid and unsafe sorting values

const invalidSortFields = [
  "password",
  "unknown",
  "",
  "NAME",
  "name DESC",
  "name; DROP TABLE patients;",
  "name OR 1=1",
  "__proto__",
  "constructor",
  "toString",
  "hasOwnProperty",
];

for (const field of invalidSortFields) {
  test(`Rejects unsafe sort field: ${JSON.stringify(field)}`, () => {
    assert.throws(
      () => getSortColumn(field, allowedColumns),
      (error: unknown) => error instanceof HttpError && error.status === 400
    );
  });
}

test("Empty sorting allowlist rejects every field", () => {
  assert.throws(() => getSortColumn("name", {}), HttpError);
});

test("Inherited sorting fields are rejected", () => {
  const columns = Object.create({
    name: "fullname",
  }) as Record<string, string>;

  assert.throws(() => getSortColumn("name", columns), HttpError);
});

// Search tests

test("Search value includes SQL wildcards", () => {
  assert.equal(getSearchValue("Ahmad"), "%Ahmad%");
});

test("Search supports Arabic names", () => {
  assert.equal(getSearchValue("محمد"), "%محمد%");
});

test("Search supports names with spaces", () => {
  assert.equal(getSearchValue("Ahmad Ali"), "%Ahmad Ali%");
});

test("Search supports apostrophes", () => {
  assert.equal(getSearchValue("O'Brien"), "%O'Brien%");
});

test("Search preserves numeric text", () => {
  assert.equal(getSearchValue("12345"), "%12345%");
});

test("Search preserves special characters", () => {
  assert.equal(getSearchValue("A_B"), "%A_B%");
});

test("Search supports maximum validated length", () => {
  const value = "a".repeat(100);

  assert.equal(getSearchValue(value), `%${value}%`);
});

// Search parameter construction

test("SQL-like search text remains a search value", () => {
  const value = "' OR 1=1 --";

  assert.equal(getSearchValue(value), `%${value}%`);
});

// Data-driven consistency testing

test("Search formatting remains consistent across 1000 values", () => {
  for (let index = 0; index < 1000; index++) {
    const value = `patient-${index}`;

    assert.equal(getSearchValue(value), `%${value}%`);
  }
});
