import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import express from "express";
import { z } from "zod";
import { DatabaseError } from "pg";

import { HttpError } from "../src/errors/HttpError";
import { errorHandler } from "../src/middleware/errorHandler";
import { requestId } from "../src/middleware/requestId";
import { notFound } from "../src/middleware/notFound";
import { parseInput, parseId, paginationSchema } from "../src/common/schemas";

let server: Server;
let baseUrl: string;

// Create an isolated HTTP application
before(async () => {
  const app = express();

  app.use(requestId);
  app.disable("x-powered-by");
  app.use(express.json({ limit: "10kb" }));

  app.get("/test/success", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.post("/test/patients", (req, res) => {
    const schema = z.object({
      name: z.string().trim().min(1),
      email: z.email(),
    });

    const patient = parseInput(schema, req.body);

    res.status(201).json(patient);
  });

  app.get("/test/patients/:id", (req, res) => {
    const id = parseId(req.params.id);

    res.json({ id });
  });

  app.get("/test/pagination", (req, res) => {
    const query = parseInput(paginationSchema, req.query);

    res.json(query);
  });

  app.get("/test/unauthorized", () => {
    throw new HttpError(401, "Unauthorized.");
  });

  app.get("/test/forbidden", () => {
    throw new HttpError(403, "Access denied.");
  });

  app.get("/test/conflict", () => {
    throw new HttpError(409, "Duplicate record.");
  });

  app.get("/test/database-error", () => {
    const error = new DatabaseError(
      "Internal database information",
      0,
      "error"
    );

    error.code = "23505";
    error.constraint = "doctors_email_key";

    throw error;
  });

  app.get("/test/unexpected", () => {
    throw new Error("Sensitive internal information");
  });

  app.get("/test/async-error", async () => {
    throw new HttpError(404, "Record not found.");
  });

  app.use(notFound);
  app.use(errorHandler);

  // Use an available port
  await new Promise<void>((resolve, reject) => {
    server = app.listen(0, "127.0.0.1", (error) => {
      if (error) {
        reject(error);
        return;
      }

      resolve();
    });
  });

  const address = server.address();

  assert.ok(address && typeof address !== "string");

  baseUrl = `http://127.0.0.1:${address.port}`;
});

// Close the server after testing
after(async () => {
  if (!server) return;

  await new Promise<void>((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error);
        return;
      }

      resolve();
    });
  });
});

// Successful requests

test("Successful request returns HTTP 200", async () => {
  const response = await fetch(`${baseUrl}/test/success`);

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "ok" });
});

test("Valid patient input returns HTTP 201", async () => {
  const response = await fetch(`${baseUrl}/test/patients`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Ahmad",
      email: "ahmad@example.com",
    }),
  });

  assert.equal(response.status, 201);

  assert.deepEqual(await response.json(), {
    name: "Ahmad",
    email: "ahmad@example.com",
  });
});

// Request ID tests

test("Response contains a valid request ID", async () => {
  const response = await fetch(`${baseUrl}/test/success`);
  const id = response.headers.get("X-Request-ID");

  assert.ok(id);

  assert.match(
    id,
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
  );

  await response.text();
});

test("Separate requests receive different IDs", async () => {
  const first = await fetch(`${baseUrl}/test/success`);
  const second = await fetch(`${baseUrl}/test/success`);

  const firstId = first.headers.get("X-Request-ID");
  const secondId = second.headers.get("X-Request-ID");

  assert.ok(firstId);
  assert.ok(secondId);
  assert.notEqual(firstId, secondId);

  await first.text();
  await second.text();
});

test("Error responses also contain a request ID", async () => {
  const response = await fetch(`${baseUrl}/test/conflict`);

  assert.equal(response.status, 409);
  assert.ok(response.headers.get("X-Request-ID"));

  await response.text();
});

// Body validation

test("Invalid patient body returns HTTP 400", async () => {
  const response = await fetch(`${baseUrl}/test/patients`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "",
      email: "invalid",
    }),
  });

  assert.equal(response.status, 400);

  const body = await response.json();

  assert.equal(body.error, "Validation failed.");
  assert.ok(Array.isArray(body.details));

  assert.ok(
    body.details.some((detail: { field: string }) => detail.field === "email")
  );
});

test("Malformed JSON returns HTTP 400", async () => {
  const response = await fetch(`${baseUrl}/test/patients`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: '{"name":',
  });

  assert.equal(response.status, 400);

  assert.deepEqual(await response.json(), {
    error: "Request body must be valid JSON.",
  });

  assert.ok(response.headers.get("X-Request-ID"));
});

test("Oversized request body returns HTTP 413", async () => {
  const response = await fetch(`${baseUrl}/test/patients`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "a".repeat(15000),
    }),
  });

  assert.equal(response.status, 413);

  assert.deepEqual(await response.json(), {
    error: "Request body is too large.",
  });
});

// Route parameter validation

test("Valid route ID returns HTTP 200", async () => {
  const response = await fetch(`${baseUrl}/test/patients/15`);

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { id: 15 });
});

test("Invalid route ID returns HTTP 400", async () => {
  const response = await fetch(`${baseUrl}/test/patients/abc`);

  assert.equal(response.status, 400);

  await response.text();
});

test("Zero route ID returns HTTP 400", async () => {
  const response = await fetch(`${baseUrl}/test/patients/0`);

  assert.equal(response.status, 400);

  await response.text();
});

// Query validation

test("Missing pagination query uses defaults", async () => {
  const response = await fetch(`${baseUrl}/test/pagination`);

  assert.equal(response.status, 200);

  assert.deepEqual(await response.json(), {
    page: 1,
    limit: 10,
  });
});

test("Valid pagination query is converted to numbers", async () => {
  const response = await fetch(`${baseUrl}/test/pagination?page=2&limit=20`);

  assert.equal(response.status, 200);

  assert.deepEqual(await response.json(), {
    page: 2,
    limit: 20,
  });
});

test("Invalid pagination query returns HTTP 400", async () => {
  const response = await fetch(`${baseUrl}/test/pagination?page=0&limit=101`);

  assert.equal(response.status, 400);

  await response.text();
});

test("Repeated pagination parameters are rejected", async () => {
  const response = await fetch(`${baseUrl}/test/pagination?limit=10&limit=20`);

  assert.equal(response.status, 400);

  await response.text();
});

// HTTP error responses

test("Unauthorized error returns HTTP 401", async () => {
  const response = await fetch(`${baseUrl}/test/unauthorized`);

  assert.equal(response.status, 401);

  assert.deepEqual(await response.json(), {
    error: "Unauthorized.",
  });
});

test("Forbidden error returns HTTP 403", async () => {
  const response = await fetch(`${baseUrl}/test/forbidden`);

  assert.equal(response.status, 403);

  assert.deepEqual(await response.json(), {
    error: "Access denied.",
  });
});

test("Unknown route returns HTTP 404", async () => {
  const response = await fetch(`${baseUrl}/unknown-route`);

  assert.equal(response.status, 404);

  const body = await response.json();

  assert.equal(typeof body.error, "string");
});

test("Conflict error returns HTTP 409", async () => {
  const response = await fetch(`${baseUrl}/test/conflict`);

  assert.equal(response.status, 409);

  assert.deepEqual(await response.json(), {
    error: "Duplicate record.",
  });
});

test("Database conflict is mapped to HTTP 409", async () => {
  const response = await fetch(`${baseUrl}/test/database-error`);

  assert.equal(response.status, 409);

  const body = await response.json();

  assert.equal(typeof body.error, "string");

  assert.ok(!JSON.stringify(body).includes("Internal database information"));
});

test("Unexpected errors return a safe HTTP 500 response", async () => {
  const response = await fetch(`${baseUrl}/test/unexpected`);

  assert.equal(response.status, 500);

  assert.deepEqual(await response.json(), {
    error: "Internal server error.",
  });
});

test("Async route errors reach the central error handler", async () => {
  const response = await fetch(`${baseUrl}/test/async-error`);

  assert.equal(response.status, 404);

  assert.deepEqual(await response.json(), {
    error: "Record not found.",
  });
});

// Security headers

test("Express implementation header is hidden", async () => {
  const response = await fetch(`${baseUrl}/test/success`);

  assert.equal(response.headers.get("X-Powered-By"), null);

  await response.text();
});

test("Error responses use JSON content type", async () => {
  const response = await fetch(`${baseUrl}/test/conflict`);

  assert.match(response.headers.get("Content-Type") ?? "", /application\/json/);

  await response.text();
});

// Concurrent requests

test("50 concurrent requests receive unique request IDs", async () => {
  const responses = await Promise.all(
    Array.from({ length: 50 }, () => fetch(`${baseUrl}/test/success`))
  );

  const ids = await Promise.all(
    responses.map(async (response) => {
      assert.equal(response.status, 200);

      const id = response.headers.get("X-Request-ID");

      assert.ok(id);

      await response.text();

      return id;
    })
  );

  assert.equal(new Set(ids).size, 50);
});
