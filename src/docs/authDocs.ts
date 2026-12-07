// OpenAPI documentation for authentication and session management.

const roles = [
  'Admin',
  'Doctor',
  'Nurse',
  'Receptionist',
  'Pharmacist',
]

const email = {
  type: 'string',
  format: 'email',
  maxLength: 100,
  description: 'Trimmed and normalized to lowercase.',
}

const staffId = {
  type: 'integer',
  minimum: 1,
  maximum: 2147483647,
  nullable: true,
  default: null,
}

export const authSchemas = {
  User: {
    type: 'object',
    required: [
      'id',
      'email',
      'role',
      'doctorId',
      'nurseId',
      'isActive',
      'createdAt',
    ],
    properties: {
      id: { type: 'integer', example: 1 },
      email: { ...email, example: 'admin@hospital.lb' },
      role: { type: 'string', enum: roles },
      doctorId: { ...staffId, example: null },
      nurseId: { ...staffId, example: null },
      isActive: { type: 'boolean', example: true },
      createdAt: {
        type: 'string',
        example: '2026-12-06 10:00:00',
      },
    },
  },

  LoginInput: {
    type: 'object',
    additionalProperties: false,
    required: ['email', 'password'],
    properties: {
      email: {
        ...email,
        example: 'admin@hospital.lb',
      },
      password: {
        type: 'string',
        format: 'password',
        minLength: 1,
        writeOnly: true,
        description: 'Maximum 72 UTF-8 bytes.',
        example: 'Password123!',
      },
    },
  },

  RegisterInput: {
    type: 'object',
    additionalProperties: false,
    required: ['email', 'password', 'role'],
    properties: {
      email: {
        ...email,
        example: 'new.receptionist@hospital.lb',
      },
      password: {
        type: 'string',
        format: 'password',
        minLength: 8,
        writeOnly: true,
        description: 'At least 8 characters and at most 72 UTF-8 bytes.',
        example: 'ExamplePassword123!',
      },
      role: {
        type: 'string',
        enum: roles,
        example: 'Receptionist',
      },
      doctorId: {
        ...staffId,
        description: 'Required for Doctor accounts. Null or omitted for other roles.',
      },
      nurseId: {
        ...staffId,
        description: 'Required for Nurse accounts. Null or omitted for other roles.',
      },
    },
    description:
      'Doctor accounts require doctorId and no nurseId. ' +
      'Nurse accounts require nurseId and no doctorId. ' +
      'Other roles cannot be linked to a doctor or nurse.',
  },
}

const requestIdHeader = {
  'X-Request-ID': {
    description: 'Unique identifier for tracing the request in server logs.',
    schema: { type: 'string', format: 'uuid' },
  },
}

const noStoreHeader = {
  'Cache-Control': {
    description: 'Prevents caching of sensitive authentication responses.',
    schema: { type: 'string', example: 'no-store' },
  },
}

const cookieHeader = {
  'Set-Cookie': {
    description:
      'Separate access_token and refresh_token cookies are issued or cleared. ' +
      'Both use HttpOnly and SameSite=Strict. Secure is enabled in production.',
    schema: { type: 'string' },
  },
}

const rateLimitHeaders = {
  RateLimit: {
    description: 'Current rate limit information.',
    schema: { type: 'string' },
  },
  'RateLimit-Policy': {
    description: 'Rate limit policy for this endpoint.',
    schema: { type: 'string' },
  },
}

const userResponse = {
  content: {
    'application/json': {
      schema: {
        type: 'object',
        required: ['data'],
        properties: {
          data: { $ref: '#/components/schemas/User' },
        },
      },
    },
  },
}

function errorResponse(
  description: string,
  example: object,
  headers: Record<string, { description: string; schema: object }> = requestIdHeader
) {
  return {
    description,
    headers,
    content: {
      'application/json': {
        schema: { $ref: '#/components/schemas/Error' },
        example,
      },
    },
  }
}

const badRequest = errorResponse(
  'Invalid request body or validation failure.',
  {
    error: 'Validation failed.',
    details: [
      {
        field: 'password',
        message: 'Password is required.',
      },
    ],
  }
)

const payloadTooLarge = errorResponse(
  'Request body exceeds the configured size limit.',
  { error: 'Request body is too large.' }
)

const serverError = errorResponse(
  'Unexpected server error. Internal details are not exposed.',
  { error: 'Internal server error.' }
)

const tooManyRequests = errorResponse(
  'The rate limit has been exceeded. Retry after the specified delay.',
  { error: 'Too many requests. Please try again later.' },
  {
    ...requestIdHeader,
    ...noStoreHeader,
    ...rateLimitHeaders,
    'Retry-After': {
      description: 'Seconds until requests may be attempted again.',
      schema: { type: 'integer', minimum: 1, example: 900 },
    },
  }
)

export const authPaths = {
  '/auth/login': {
    post: {
      tags: ['Auth'],
      operationId: 'login',
      summary: 'Authenticate a staff account',
      description:
        'Validates credentials and issues an access JWT and a refresh token. ' +
        'Tokens are delivered through HttpOnly cookies, not the JSON body. ' +
        'Default access token lifetime is 15 minutes and refresh session lifetime is 7 days. ' +
        'Rate limit: 10 unsuccessful requests per IP in 15 minutes. ' +
        'Successful requests are removed from the counter after completion. ' +
        'Example seeded credentials are for local development only.',
      security: [],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/LoginInput' },
          },
        },
      },
      responses: {
        200: {
          description: 'Authenticated successfully.',
          ...userResponse,
          headers: {
            ...requestIdHeader,
            ...noStoreHeader,
            ...cookieHeader,
            ...rateLimitHeaders,
          },
        },
        400: badRequest,
        401: errorResponse(
          'Invalid email or password.',
          { error: 'Invalid email or password.' }
        ),
        403: errorResponse(
          'Account is disabled.',
          { error: 'This account is disabled.' }
        ),
        413: payloadTooLarge,
        429: tooManyRequests,
        500: serverError,
      },
    },
  },

  '/auth/register': {
    post: {
      tags: ['Auth'],
      operationId: 'registerStaff',
      summary: 'Create a staff account (Admin only)',
      description:
        'Requires an authenticated Admin. Passwords are hashed before storage. ' +
        'Email addresses must be unique. Doctor and Nurse accounts require ' +
        'their corresponding staff identifiers. ' +
        'Rate limit: 20 requests per IP in 15 minutes.',
      security: [{ cookieAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/RegisterInput' },
            examples: {
              receptionist: {
                summary: 'Receptionist account',
                value: {
                  email: 'new.receptionist@hospital.lb',
                  password: 'ExamplePassword123!',
                  role: 'Receptionist',
                },
              },
              doctor: {
                summary: 'Doctor account',
                value: {
                  email: 'new.doctor@hospital.lb',
                  password: 'ExamplePassword123!',
                  role: 'Doctor',
                  doctorId: 1,
                },
              },
              nurse: {
                summary: 'Nurse account',
                value: {
                  email: 'new.nurse@hospital.lb',
                  password: 'ExamplePassword123!',
                  role: 'Nurse',
                  nurseId: 1,
                },
              },
            },
          },
        },
      },
      responses: {
        201: {
          description: 'Staff account created. No password or token is returned.',
          ...userResponse,
          headers: {
            ...requestIdHeader,
            ...rateLimitHeaders,
          },
        },
        400: errorResponse(
          'Invalid registration data.',
          {
            error: 'Validation failed.',
            details: [
              {
                field: 'doctorId',
                message: 'Doctor accounts require a doctorId and no nurseId.',
              },
            ],
          }
        ),
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
        404: errorResponse(
          'Referenced doctor or nurse does not exist.',
          { error: 'Doctor not found.' }
        ),
        409: { $ref: '#/components/responses/Conflict' },
        413: payloadTooLarge,
        429: tooManyRequests,
        500: serverError,
      },
    },
  },

  '/auth/refresh': {
    post: {
      tags: ['Auth'],
      operationId: 'refreshSession',
      summary: 'Refresh and rotate authentication tokens',
      description:
        'Requires a valid refresh_token cookie, but does not require a valid access JWT. ' +
        'Issues a new access JWT and rotates the refresh token. ' +
        'The previous refresh token becomes invalid. ' +
        'Rotation preserves the original session expiration. ' +
        'Clients should serialize refresh requests to avoid concurrent rotation failures. ' +
        'Rate limit: 60 requests per IP in 15 minutes.',
      security: [],
      responses: {
        200: {
          description: 'Session refreshed and new cookies issued.',
          ...userResponse,
          headers: {
            ...requestIdHeader,
            ...noStoreHeader,
            ...cookieHeader,
            ...rateLimitHeaders,
          },
        },
        401: errorResponse(
          'Missing, invalid, expired, revoked or already rotated refresh token.',
          { error: 'Invalid or expired refresh token.' }
        ),
        403: errorResponse(
          'Account is no longer active.',
          { error: 'This account is disabled.' }
        ),
        429: tooManyRequests,
        500: serverError,
      },
    },
  },

  '/auth/logout': {
    post: {
      tags: ['Auth'],
      operationId: 'logout',
      summary: 'Log out and clear authentication cookies',
      description:
        'Revokes the refresh session associated with the supplied refresh cookie, if valid, ' +
        'and clears both authentication cookies. ' +
        'An already issued access JWT may remain valid until its expiration. ' +
        'No valid access JWT is required to log out.',
      security: [],
      responses: {
        204: {
          description: 'Logout completed. No response body.',
          headers: {
            ...requestIdHeader,
            ...noStoreHeader,
            ...cookieHeader,
          },
        },
        500: serverError,
      },
    },
  },

  '/auth/me': {
    get: {
      tags: ['Auth'],
      operationId: 'getCurrentUser',
      summary: 'Get the authenticated user profile',
      description:
        'Returns current account information from the database. ' +
        'Requires a valid access_token cookie and an active account. ' +
        'Passwords, password hashes and authentication tokens are not exposed.',
      security: [{ cookieAuth: [] }],
      responses: {
        200: {
          description: 'Current authenticated user.',
          ...userResponse,
          headers: {
            ...requestIdHeader,
            ...noStoreHeader,
          },
        },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
        500: serverError,
      },
    },
  },
}