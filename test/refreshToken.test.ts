import { test } from "node:test";
import assert from "node:assert/strict";

import {
  generateRefreshToken,
  hashRefreshToken,
  isValidRefreshToken,
} from "../src/utils/refreshToken";

// Token generation

test("refresh token contains 64 hexadecimal characters", () => {
  const token = generateRefreshToken();

  assert.equal(token.length, 64);
  assert.match(token, /^[a-f0-9]{64}$/);
});

test("generated refresh tokens are different", () => {
  const first = generateRefreshToken();
  const second = generateRefreshToken();

  assert.notEqual(first, second);
});

test("100 generated refresh tokens are unique", () => {
  const tokens = new Set<string>();

  for (let i = 0; i < 100; i++) {
    tokens.add(generateRefreshToken());
  }

  assert.equal(tokens.size, 100);
});

// Token hashing

test("refresh token hash contains 64 hexadecimal characters", () => {
  const hash = hashRefreshToken(generateRefreshToken());

  assert.equal(hash.length, 64);
  assert.match(hash, /^[a-f0-9]{64}$/);
});

test("refresh token is not stored as plain text", () => {
  const token = generateRefreshToken();

  assert.notEqual(hashRefreshToken(token), token);
});

test("the same refresh token produces the same hash", () => {
  const token = generateRefreshToken();

  assert.equal(hashRefreshToken(token), hashRefreshToken(token));
});

test("different refresh tokens produce different hashes", () => {
  assert.notEqual(
    hashRefreshToken(generateRefreshToken()),
    hashRefreshToken(generateRefreshToken())
  );
});

test("refresh token hashing uses SHA-256", () => {
  assert.equal(
    hashRefreshToken("abc"),
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
  );
});

// Token format validation

test("generated refresh token passes validation", () => {
  assert.equal(isValidRefreshToken(generateRefreshToken()), true);
});

const invalidTokens = [
  "",
  "invalid-token",
  "a".repeat(63),
  "a".repeat(65),
  "g".repeat(64),
  "A".repeat(64),
  " ".repeat(64),
  "a".repeat(64) + " ",
  " " + "a".repeat(64),
  "' OR 1=1 --",
];

for (const [index, token] of invalidTokens.entries()) {
  test(`invalid refresh token format ${index + 1} is rejected`, () => {
    assert.equal(isValidRefreshToken(token), false);
  });
}
