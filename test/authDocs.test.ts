import { test } from "node:test";
import assert from "node:assert/strict";

import {
  authPaths,
  authSchemas,
} from "../src/docs/authDocs";

test("All five authentication endpoints are documented", () => {
  assert.deepEqual(
    Object.keys(authPaths).sort(),
    [
      "/auth/login",
      "/auth/register",
      "/auth/refresh",
      "/auth/logout",
      "/auth/me",
    ].sort()
  );
});

test("Login does not require an existing access token", () => {
  assert.deepEqual(
    authPaths["/auth/login"].post.security,
    []
  );
});

test("Registration requires cookie authentication", () => {
  assert.deepEqual(
    authPaths["/auth/register"].post.security,
    [{ cookieAuth: [] }]
  );
});

test("Profile requires cookie authentication", () => {
  assert.deepEqual(
    authPaths["/auth/me"].get.security,
    [{ cookieAuth: [] }]
  );
});

test("Refresh does not require an access JWT", () => {
  assert.deepEqual(
    authPaths["/auth/refresh"].post.security,
    []
  );
});

test("Logout does not require an access JWT", () => {
  assert.deepEqual(
    authPaths["/auth/logout"].post.security,
    []
  );
});

test("Authentication rate limits are documented", () => {
  const operations = [
    authPaths["/auth/login"].post,
    authPaths["/auth/register"].post,
    authPaths["/auth/refresh"].post,
  ];

  for (const operation of operations) {
    const response = operation.responses[429];

    assert.ok(response);
    assert.ok(response.headers["Retry-After"]);
    assert.ok(response.headers["RateLimit"]);
    assert.ok(response.headers["RateLimit-Policy"]);
    assert.ok(response.headers["X-Request-ID"]);

    assert.equal(
      response.content["application/json"].schema.$ref,
      "#/components/schemas/Error"
    );
  }
});

test("All authentication operations document HTTP 500", () => {
  const operations = [
    authPaths["/auth/login"].post,
    authPaths["/auth/register"].post,
    authPaths["/auth/refresh"].post,
    authPaths["/auth/logout"].post,
    authPaths["/auth/me"].get,
  ];

  for (const operation of operations) {
    assert.ok(operation.responses[500]);
  }
});

test("Public user schema excludes authentication secrets", () => {
  const fields = Object.keys(authSchemas.User.properties);

  for (const secret of [
    "password",
    "passwordHash",
    "token",
    "accessToken",
    "refreshToken",
  ]) {
    assert.ok(!fields.includes(secret));
  }
});

test("Login and registration reject additional properties", () => {
  assert.equal(
    authSchemas.LoginInput.additionalProperties,
    false
  );

  assert.equal(
    authSchemas.RegisterInput.additionalProperties,
    false
  );
});

test("Password fields are documented as write only", () => {
  assert.equal(
    authSchemas.LoginInput.properties.password.writeOnly,
    true
  );

  assert.equal(
    authSchemas.RegisterInput.properties.password.writeOnly,
    true
  );
});

test("Registration documents all five supported roles", () => {
  assert.deepEqual(
    authSchemas.RegisterInput.properties.role.enum,
    [
      "Admin",
      "Doctor",
      "Nurse",
      "Receptionist",
      "Pharmacist",
    ]
  );
});

test("Login and refresh document issued cookies", () => {
  assert.ok(
    authPaths["/auth/login"].post.responses[200]
      .headers["Set-Cookie"]
  );

  assert.ok(
    authPaths["/auth/refresh"].post.responses[200]
      .headers["Set-Cookie"]
  );
});

test("Logout documents HTTP 204 without a response body", () => {
  const response = authPaths["/auth/logout"].post.responses[204];

  assert.ok(response);
  assert.ok(!("content" in response));
  assert.ok(response.headers["Set-Cookie"]);
});

test("Registration documents HTTP 201 and HTTP 409", () => {
  const responses = authPaths["/auth/register"].post.responses;

  assert.ok(responses[201]);
  assert.ok(responses[409]);
});