# Authentication Rate Limiting

## Overview

Authentication endpoints are protected against excessive
requests and repeated unsuccessful login attempts.

The implementation uses express-rate-limit and integrates
with centralized error handling and security audit logging.

## Rate Limit Policy

| Endpoint | Limit | Window |
| --- | --- | --- |
| POST /api/auth/login | 10 unsuccessful requests | 15 minutes |
| POST /api/auth/register | 20 requests | 15 minutes |
| POST /api/auth/refresh | 60 requests | 15 minutes |

Successful login requests are removed from the counter
after completion. In-flight requests are counted temporarily.

Logout and profile endpoints retain their existing behavior.

## Middleware Order

1. Security audit middleware
2. Rate limiting middleware
3. Authentication and authorization when required
4. Controller
5. Centralized error handling

## Error Response

HTTP 429 Too Many Requests

    {
      "error": "Too many requests. Please try again later."
    }

Response headers:

- Retry-After
- RateLimit
- RateLimit-Policy
- Cache-Control: no-store

## Testing

17 automated rate limiting tests cover:

- Request thresholds
- Concurrent requests
- Successful and failed login attempts
- Independent endpoint limits
- Automatic window reset
- Controller protection
- Response headers
- Security audit integration
- Actual authentication routes

## Limitations

The implementation uses an in-memory store and IP-based
rate limiting.

Counters reset when the server restarts.

Clients sharing an IP address share the same rate limit.

Distributed deployments require a shared rate limit store.
Reverse proxy deployments require a correctly configured
Express trust proxy setting.

IP-based protection alone cannot prevent every distributed
authentication attack.

Requests rejected by the JSON parser before reaching the
authentication routes are outside this rate limiting scope.

## Scope

No rate limiting policies were added to other team modules.
No database schema changes were required.