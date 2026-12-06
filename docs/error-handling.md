# Centralized Error Handling and Validation

## Overview

The application uses a centralized error-handling architecture
to provide consistent API responses, reusable validation,
database error mapping and structured diagnostics.

## Architecture

- `src/errors/HttpError.ts`
  Represents application errors with HTTP status codes
  and optional field-level validation details.

- `src/errors/pgErrors.ts`
  Converts PostgreSQL errors into safe application errors.

- `src/middleware/errorHandler.ts`
  Handles application, database and request parsing errors.

- `src/utils/errorLogger.ts`
  Produces structured JSON diagnostics for unexpected errors.

- `src/common/schemas.ts`
  Provides reusable, type-safe Zod validation.

## Usage

Throw an application error from a service:

```typescript
throw new HttpError(404, "Patient not found.");
```

Validate input using a reusable schema:

```typescript
const input = parseInput(schema, requestBody);
```

The centralized error handler generates the HTTP response.

## HTTP Status Codes

| Status | Meaning |
| --- | --- |
| 400 | Invalid input or validation failure |
| 401 | Authentication required |
| 403 | Permission denied |
| 404 | Resource not found |
| 409 | Database or business conflict |
| 413 | Request body too large |
| 415 | Unsupported media type |
| 500 | Unexpected internal error |

## Response Examples

Missing resource:

```json
{
  "error": "Patient not found."
}
```

Validation failure:

```json
{
  "error": "Validation failed.",
  "details": [
    {
      "field": "email",
      "message": "Invalid email address"
    }
  ]
}
```

Unexpected server error:

```json
{
  "error": "Internal server error."
}
```

## PostgreSQL Error Mapping

The database error mapper supports all 18 current
foreign key constraints, including two composite
constraints with domain-specific messages.

It also handles unique constraints, check constraints,
exclusion constraints, invalid formats, required fields
and numeric range errors.

Unknown constraints use safe fallback messages.

Constraint lookups reject inherited object properties.

## Head Doctor Business Rules

A department head must belong to the same department.

An assigned head doctor cannot move to another department
until the head doctor assignment is removed.

Both cases return HTTP 409 with specific messages.

These rules are verified against real PostgreSQL constraints.

## Structured Logging

Unexpected server errors are logged with:

- Timestamp
- Severity level
- Event name
- Request ID
- HTTP method
- HTTP status
- Error name
- Diagnostic message
- Stack frames
- PostgreSQL error code when available
- Nested error causes

Circular references and excessive cause depth are limited.

## Security and Privacy

Client responses never include unexpected internal
error messages or stack traces.

Raw PostgreSQL error details are excluded from logging.

Known sensitive patterns are redacted, including passwords,
tokens, authorization headers, cookies, email addresses
and PostgreSQL connection URLs.

Production mode suppresses arbitrary application error messages.

Redaction is best-effort and is not a guarantee that all
personal or medical information will be removed.

Development diagnostics must only be used with test data.
Production deployments require restricted log access,
retention policies and additional privacy controls.

## Testing

Run the complete automated test suite:

```bash
npm run test:all
```

Run advanced error tests:

```bash
npx tsx --test test/advancedErrors.test.ts
```

Run PostgreSQL integration tests:

```bash
npx tsx --test test/database.integration.ts
```

Use a local, seeded development database for integration tests.
Database scenarios use transactions and rollback.
Sequence counters may still advance.

## Verified Results

- TypeScript compilation: passed
- Unit and HTTP tests: 295 passed
- Integration tests: 51 passed
- Total: 346 passed
- Failed: 0
- Skipped: 0

This review adds 50 advanced unit tests and
3 PostgreSQL integration tests.

## Compatibility

The existing API response structure is preserved.

No database schema changes or additional dependencies
are required.

Existing feature modules and shared validation schemas
remain unchanged.