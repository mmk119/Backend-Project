import assert from "node:assert/strict";
import { test } from "node:test";
import jwt from "jsonwebtoken";

import { registerSchema, loginSchema } from "../src/modules/auth/authSchema";
import { hashPassword, verifyPassword } from "../src/utils/password";
import { generateToken, verifyToken } from "../src/utils/jwt";
import { HttpError } from "../src/errors/HttpError";
import { env } from "../src/config/env";

const validUser = {
  email: "test@hospital.lb",
  password: "TestPassword123!",
  role: "Receptionist",
};

// Registration validation

test("valid registration input is accepted", () => {
  assert.equal(registerSchema.safeParse(validUser).success, true);
});

test("registration normalizes email addresses", () => {
  const result = registerSchema.parse({
    ...validUser,
    email: " TEST@hospital.lb ",
  });

  assert.equal(result.email, "test@hospital.lb");
});

test("registration rejects invalid email", () => {
  assert.equal(
    registerSchema.safeParse({
      ...validUser,
      email: "invalid-email",
    }).success,
    false
  );
});

test("registration rejects short password", () => {
  assert.equal(
    registerSchema.safeParse({
      ...validUser,
      password: "123",
    }).success,
    false
  );
});

test("registration rejects passwords over 72 bytes", () => {
  assert.equal(
    registerSchema.safeParse({
      ...validUser,
      password: "a".repeat(73),
    }).success,
    false
  );
});

test("registration rejects unknown roles", () => {
  assert.equal(
    registerSchema.safeParse({
      ...validUser,
      role: "Manager",
    }).success,
    false
  );
});

test("doctor registration requires doctorId", () => {
  assert.equal(
    registerSchema.safeParse({
      ...validUser,
      role: "Doctor",
    }).success,
    false
  );
});

test("doctor registration accepts a valid doctorId", () => {
  assert.equal(
    registerSchema.safeParse({
      ...validUser,
      role: "Doctor",
      doctorId: 1,
    }).success,
    true
  );
});

test("nurse registration requires nurseId", () => {
  assert.equal(
    registerSchema.safeParse({
      ...validUser,
      role: "Nurse",
    }).success,
    false
  );
});

test("nurse registration accepts a valid nurseId", () => {
  assert.equal(
    registerSchema.safeParse({
      ...validUser,
      role: "Nurse",
      nurseId: 1,
    }).success,
    true
  );
});

test("doctor cannot be linked to a nurse", () => {
  assert.equal(
    registerSchema.safeParse({
      ...validUser,
      role: "Doctor",
      doctorId: 1,
      nurseId: 1,
    }).success,
    false
  );
});

test("receptionist cannot have a doctorId", () => {
  assert.equal(
    registerSchema.safeParse({
      ...validUser,
      doctorId: 1,
    }).success,
    false
  );
});

test("registration rejects unknown fields", () => {
  assert.equal(
    registerSchema.safeParse({
      ...validUser,
      isActive: true,
    }).success,
    false
  );
});

// Login validation

test("valid login input is accepted", () => {
  assert.equal(
    loginSchema.safeParse({
      email: validUser.email,
      password: validUser.password,
    }).success,
    true
  );
});

test("login rejects missing password", () => {
  assert.equal(
    loginSchema.safeParse({
      email: validUser.email,
    }).success,
    false
  );
});

test("login rejects empty password", () => {
  assert.equal(
    loginSchema.safeParse({
      email: validUser.email,
      password: "",
    }).success,
    false
  );
});

test("login rejects additional role field", () => {
  assert.equal(loginSchema.safeParse(validUser).success, false);
});

// Password security

test("password hashing does not store plain text", async () => {
  const hash = await hashPassword(validUser.password);

  assert.notEqual(hash, validUser.password);
  assert.equal(hash.length, 60);
});

test("correct password matches its hash", async () => {
  const hash = await hashPassword(validUser.password);

  assert.equal(await verifyPassword(validUser.password, hash), true);
});

test("incorrect password does not match its hash", async () => {
  const hash = await hashPassword(validUser.password);

  assert.equal(await verifyPassword("WrongPassword!", hash), false);
});

test("identical passwords produce different hashes", async () => {
  const first = await hashPassword(validUser.password);
  const second = await hashPassword(validUser.password);

  assert.notEqual(first, second);
});

// JWT security

test("generated token contains the correct user ID", () => {
  const token = generateToken(1);

  assert.equal(verifyToken(token), 1);
});

test("generated token has an expiration date", () => {
  const payload = jwt.decode(generateToken(1));

  assert.ok(payload && typeof payload === "object");
  assert.equal(typeof payload.exp, "number");
  assert.equal(typeof payload.iat, "number");
  assert.ok(payload.exp! > payload.iat!);
});

test("invalid token returns HTTP 401", () => {
  assert.throws(
    () => verifyToken("invalid.token.value"),
    (error: unknown) => error instanceof HttpError && error.status === 401
  );
});

test("expired token returns HTTP 401", () => {
  const token = jwt.sign({}, env.jwtSecret, {
    subject: "1",
    expiresIn: -60,
    algorithm: "HS256",
  });

  assert.throws(
    () => verifyToken(token),
    (error: unknown) =>
      error instanceof HttpError &&
      error.status === 401 &&
      error.message === "Token has expired."
  );
});

test("token signed with a wrong secret is rejected", () => {
  const token = jwt.sign({}, "different-test-secret", {
    subject: "1",
    expiresIn: "1h",
    algorithm: "HS256",
  });

  assert.throws(
    () => verifyToken(token),
    (error: unknown) => error instanceof HttpError && error.status === 401
  );
});

test("token with an invalid user ID is rejected", () => {
  const token = jwt.sign({}, env.jwtSecret, {
    subject: "0",
    expiresIn: "1h",
    algorithm: "HS256",
  });

  assert.throws(
    () => verifyToken(token),
    (error: unknown) => error instanceof HttpError && error.status === 401
  );
});

test("token without a subject is rejected", () => {
  const token = jwt.sign({}, env.jwtSecret, {
    expiresIn: "1h",
    algorithm: "HS256",
  });

  assert.throws(
    () => verifyToken(token),
    (error: unknown) => error instanceof HttpError && error.status === 401
  );
});

test("unexpected JWT algorithm is rejected", () => {
  const token = jwt.sign({}, env.jwtSecret, {
    subject: "1",
    expiresIn: "1h",
    algorithm: "HS384",
  });

  assert.throws(
    () => verifyToken(token),
    (error: unknown) => error instanceof HttpError && error.status === 401
  );
});

test("token without expiration is rejected", () => {
  const token = jwt.sign({}, env.jwtSecret, {
    subject: "1",
    algorithm: "HS256",
  });

  assert.throws(
    () => verifyToken(token),
    (error: unknown) => error instanceof HttpError && error.status === 401
  );
});
