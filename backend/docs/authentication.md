# Authentication and Authorization

## 1. Overview

The Hospital Management System implements JWT-based authentication, role-based access control, and refresh token rotation using Express.js, TypeScript, and PostgreSQL.

The authentication module provides user registration, login, logout, profile retrieval, and session renewal.

## 2. Technologies

- Express.js
- TypeScript
- PostgreSQL
- JSON Web Token (JWT)
- bcryptjs
- Zod
- Node.js Crypto
- HttpOnly Cookies
- Postman and Newman

## 3. Authentication Endpoints

| Method | Endpoint           | Access              | Success Status |
| ------ | ------------------ | ------------------- | -------------- |
| POST   | /api/auth/register | Admin only          | 201            |
| POST   | /api/auth/login    | Public              | 200            |
| POST   | /api/auth/refresh  | Valid refresh token | 200            |
| POST   | /api/auth/logout   | Public              | 204            |
| GET    | /api/auth/me       | Authenticated users | 200            |

## 4. User Roles

The system supports five user roles:

- Admin
- Doctor
- Nurse
- Receptionist
- Pharmacist

The authenticate middleware verifies the access token and retrieves the current user from the database.

The authorize middleware checks whether the authenticated user has the required role to perform an operation.

Registration is restricted to administrators to prevent unauthorized staff account creation.

## 5. Security Features

- Password hashing using bcrypt.
- JWT signature and expiration verification.
- Environment variable validation.
- Parameterized PostgreSQL queries.
- Email normalization and uniqueness validation.
- Input validation using Zod.
- HttpOnly and SameSite Strict authentication cookies.
- Secure cookie configuration in production.
- Disabled account protection.
- Password hashes and authentication tokens excluded from JSON responses.
- Centralized error handling.

## 6. Token Configuration

| Configuration            | Value                             |
| ------------------------ | --------------------------------- |
| Access token lifetime    | 15 minutes                        |
| Refresh session lifetime | 7 days                            |
| JWT algorithm            | HS256                             |
| Refresh token generation | 32 cryptographically random bytes |
| Refresh token hashing    | SHA-256                           |

Access tokens are stored in the access_token cookie.

Refresh tokens are stored in the refresh_token cookie, with their hashes persisted in PostgreSQL.

## 7. Refresh Token Rotation

When a user logs in, the server creates an access token and a refresh session.

When the access token expires, the client can request a new access token through the refresh endpoint.

The server validates the refresh token, replaces its stored hash, and issues new authentication cookies.

The previous refresh token becomes invalid. Rotation preserves the original session expiration date.

Atomic database updates prevent concurrent requests from successfully reusing the same refresh token.

## 8. Session Revocation

Logging out revokes the current refresh session and clears both authentication cookies.

A revoked refresh token cannot be used to renew authentication.

Independent login sessions are maintained separately.

## 9. Error Responses

| Status | Description                                             |
| ------ | ------------------------------------------------------- |
| 400    | Invalid request data                                    |
| 401    | Missing, invalid, or expired authentication credentials |
| 403    | Insufficient permissions or disabled account            |
| 404    | Referenced resource not found                           |
| 409    | Duplicate or conflicting data                           |
| 500    | Unexpected server error                                 |

## 10. Database Migration

The refresh token implementation requires:

database/migrations/003_create_refresh_tokens.sql

For an existing local database where this migration has not been applied, run the following commands from the project root:

```powershell
docker cp database/migrations/003_create_refresh_tokens.sql hospital-db:/tmp/003_create_refresh_tokens.sql

docker exec hospital-db psql -U hospital -d hospital_db -v ON_ERROR_STOP=1 -f /tmp/003_create_refresh_tokens.sql
```

Apply the migration only once. Do not reset an existing database containing required data.

## 11. Environment Configuration

```dotenv
JWT_EXPIRES_IN=15m
REFRESH_TOKEN_EXPIRES_IN=7d
BCRYPT_ROUNDS=10
```

The JWT secret must contain at least 32 characters.

Actual secrets and database credentials must remain in the local .env file and must not be committed to version control.

## 12. Testing

Run the automated test suite:

```bash
npm run test:all
```

Run the authentication Postman collection with the local API running:

```bash
npx newman run postman/hospital-api.postman_collection.json --folder Auth
```

### Verified Results

| Test category                     | Passed | Failed |
| --------------------------------- | -----: | -----: |
| Project Unit and HTTP Tests       |    245 |      0 |
| Project Integration Tests         |     48 |      0 |
| Total Automated Tests             |    293 |      0 |
| Authentication Postman Requests   |     23 |      0 |
| Authentication Postman Assertions |     56 |      0 |

The tests cover registration, authentication, authorization middleware, validation, password hashing, token expiration, refresh token rotation, concurrent refresh requests, and session revocation.

Postman tests use local development accounts and may create temporary test users.

## 13. Frontend Integration

Frontend requests must include credentials when communicating with the API.

```javascript
fetch("http://localhost:3000/api/auth/me", {
  credentials: "include",
});
```

When an access token expires, the frontend should attempt a single refresh request before retrying the original request.

Concurrent refresh requests should be coordinated, and refresh and logout operations should not overlap.

If refreshing fails, the user should be redirected to the login page.

## 14. Current Limitations

- Previously issued access tokens remain valid until expiration, unless the associated account is disabled or removed.
- Refresh token reuse is rejected, but automatic token-family revocation is not implemented.
- Login rate limiting is not implemented.
- Production HTTPS and cookie behavior require deployment verification.
- Role and ownership restrictions must be integrated into the remaining business modules before production use.

## 15. Conclusion

The authentication module implements the required authentication functionality and the refresh token bonus, with automated and API-level testing.

The module is prepared for team code review and integration into the Hospital Management System.
