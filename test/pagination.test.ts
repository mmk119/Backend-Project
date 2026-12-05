import { test } from "node:test";
import assert from "node:assert/strict";
import { getOffset, buildPagination } from "../src/utils/pagination";

// Offset calculation

test("First page starts at offset zero", () => {
  assert.equal(getOffset(1, 10), 0);
});

test("Second page starts at offset ten", () => {
  assert.equal(getOffset(2, 10), 10);
});

test("Third page with limit twenty", () => {
  assert.equal(getOffset(3, 20), 40);
});

test("Minimum page size works correctly", () => {
  assert.equal(getOffset(5, 1), 4);
});

test("Maximum validated pagination calculates correct offset", () => {
  assert.equal(getOffset(1000000, 100), 99999900);
});

// Pagination metadata

test("Pagination returns correct metadata", () => {
  assert.deepEqual(buildPagination(1, 10, 100), {
    total: 100,
    page: 1,
    limit: 10,
    totalPages: 10,
  });
});

test("Empty database returns zero total pages", () => {
  assert.deepEqual(buildPagination(1, 10, 0), {
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 0,
  });
});

test("Partial last page is counted correctly", () => {
  assert.equal(buildPagination(1, 10, 101).totalPages, 11);
});

test("Single record produces one page", () => {
  assert.equal(buildPagination(1, 10, 1).totalPages, 1);
});

test("Total below page size produces one page", () => {
  assert.equal(buildPagination(1, 100, 5).totalPages, 1);
});

test("Requested page is preserved", () => {
  const result = buildPagination(3, 10, 100);

  assert.equal(result.page, 3);
});

test("Requested page beyond available pages is preserved", () => {
  const result = buildPagination(5, 10, 15);

  assert.equal(result.page, 5);
  assert.equal(result.totalPages, 2);
});

// Data-driven consistency testing

test("Offset remains consistent across 1000 pages", () => {
  for (let page = 1; page <= 1000; page++) {
    const current = getOffset(page, 10);
    const next = getOffset(page + 1, 10);

    assert.equal(next - current, 10);
  }
});

test("Total pages remain consistent across 1000 totals", () => {
  for (let total = 0; total <= 1000; total++) {
    const result = buildPagination(1, 10, total);

    assert.equal(result.totalPages, Math.ceil(total / 10));
  }
});
