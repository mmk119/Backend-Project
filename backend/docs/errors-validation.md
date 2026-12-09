# Errors & Validation

## Overview

The Errors & Validation module provides centralized error handling,
reusable input validation, database error mapping, pagination,
query utilities, and request tracking for the Hospital API.

## Module Structure

| File                           | Responsibility                |
| ------------------------------ | ----------------------------- |
| src/errors/HttpError.ts        | Custom HTTP error class       |
| src/errors/pgErrors.ts         | PostgreSQL error mapping      |
| src/middleware/errorHandler.ts | Central error handling        |
| src/middleware/requestId.ts    | Unique request identification |
| src/common/schemas.ts          | Shared Zod validation         |
| src/utils/pagination.ts        | Pagination calculations       |
| src/utils/query.ts             | Search and sorting helpers    |

## HTTP Status Codes

| Status | Description               |
| ------ | ------------------------- |
| 400    | Invalid input or request  |
| 401    | Authentication required   |
| 403    | Access forbidden          |
| 404    | Resource not found        |
| 409    | Resource conflict         |
| 413    | Request body too large    |
| 415    | Unsupported media type    |
| 500    | Unexpected internal error |

## Error Response Format

Standard error:

```json
{
  "error": "Record not found."
}
```

Validation error:

```json
{
  "error": "Validation failed.",
  "details": [
    {
      "field": "email",
      "message": "Invalid email address."
    }
  ]
}
```

Validation details are optional.

## Validation

The service layer validates input using reusable Zod schemas.

```typescript
const data = parseInput(schema, input);
const id = parseId(params.id);
```

Shared validation supports:

- Positive integer IDs
- Email addresses
- Phone numbers
- ISO dates
- Time values
- Pagination parameters
- Search values
- Sorting direction

## Database Error Mapping

| SQLSTATE | Description                    | HTTP      |
| -------- | ------------------------------ | --------- |
| 23505    | Unique violation               | 409       |
| 23503    | Foreign key violation          | 404 / 409 |
| 23514    | Check constraint violation     | 400       |
| 23502    | Required field missing         | 400       |
| 23P01    | Exclusion constraint violation | 409       |
| 22P02    | Invalid text representation    | 400       |
| 22007    | Invalid date format            | 400       |
| 22008    | Date value out of range        | 400       |
| 22001    | Value too long                 | 400       |
| 22003    | Numeric value out of range     | 400       |

Unknown database errors return a generic internal server error
through the central error handler.

## Pagination

Default values:

- Page: 1
- Limit: 10
- Maximum limit: 100

```typescript
const offset = getOffset(page, limit);
const pagination = buildPagination(page, limit, total);
```

Pagination metadata contains total, page, limit and totalPages.

## Search and Sorting

Sorting fields must be selected from a fixed allowlist.

Search values must be passed as SQL parameters.

Raw user input must never be concatenated into SQL queries.

Repositories must apply consistent filtering to both the data
query and the total count query.

## Request Tracking

Each request receives a unique UUID through the
X-Request-ID response header.

Request IDs are also included in unexpected error logs.

## Security

- Unexpected errors do not expose internal stack traces.
- Raw database error details are not returned to clients.
- Sorting helpers reject unauthorized column names.
- Parameterized SQL is required in repositories.
- Sensitive credentials must not be committed.
- Request bodies are limited to 10 KB.

## Testing

Run TypeScript validation:

```bash
npm run typecheck
```

Run unit and isolated HTTP tests:

```bash
npm test
```

Run PostgreSQL integration tests:

```bash
npm run test:integration
```

Run the production build:

```bash
npm run build
```

Check reported dependency vulnerabilities:

```bash
npm audit
```

Database integration tests require a running local PostgreSQL
development database with migrations and seed data applied.

These tests must not run against production databases.

## Verified Testing Results

| Test category                | Passed | Failed |
| ---------------------------- | ------ | ------ |
| Unit and isolated HTTP tests | 146    | 0      |
| PostgreSQL integration tests | 15     | 0      |
| Manual PostgreSQL checks     | 13     | 0      |
| Live API checks              | 3      | 0      |

Total automated tests: 161.

TypeScript validation and production build passed.

NPM audit reported zero vulnerabilities at the time of testing.

Concurrent testing includes 50 HTTP requests and 20 database
queries within the respective automated test cases.

## Postman

Import the following files:

- postman/hospital-api.postman_collection.json
- postman/local.postman_environment.json

Select the Local environment and start the development server.

Run the Health and Errors & Validation folders.

## Limitations

- Database tests depend on seeded development data.
- Rollback protects test records but may consume sequence IDs.
- Foreign key classification partially depends on PostgreSQL
  error detail text.
- Concurrent query tests do not prove every business-level
  race condition is prevented.
- Full CRUD, authentication and authorization testing must
  continue as the remaining modules are integrated.
