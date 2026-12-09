# Authentication Security Audit Logging

## Architecture

Security audit logging is independent of application
error logging and authentication business logic.

Files:

- src/utils/auditLogger.ts
- src/middleware/auditAuth.ts

The audit middleware records the final HTTP response
status through the response finish event.

## Supported Events

- auth.login
- auth.register
- auth.refresh
- auth.logout
- auth.profile

## Audit Fields

- Timestamp
- Severity level
- Event category
- Event name
- Outcome
- Request ID
- Actor user ID when available
- Subject user ID when available
- HTTP status

## Security

Audit logging excludes request bodies, passwords,
email addresses, authorization headers and tokens.

Only validated numeric user identifiers are recorded.

Each completed response produces one audit event.

Authentication and authorization behavior remains unchanged.

## Testing

- 33 unit and middleware tests passed.
- 9 HTTP tests using real routes and mocked services passed.

Run:

    npx tsx --test test/auditLogger.test.ts
    npx tsx --test test/auditHttp.test.ts
    npm run test:all

## Limitations

Audit events are written to the console as structured JSON.
Persistent storage and tamper-resistant logging are not implemented.

Requests rejected before reaching the route middleware,
and interrupted responses, are not covered.

A successful logout response does not necessarily prove
that an existing session was revoked.

Production requires protected log storage, monitoring,
retention policies and appropriate access controls.