// Swagger docs for /api/auth: login, logout, refresh, the current user and register.

export const authSchemas = {
  User: {
    type: 'object',
    properties: {
      id: { type: 'integer', example: 1 },
      email: { type: 'string', example: 'admin@hospital.lb' },
      role: { type: 'string', enum: ['Admin', 'Doctor', 'Nurse', 'Receptionist', 'Pharmacist'] },
      doctorId: { type: 'integer', nullable: true, example: null },
      nurseId: { type: 'integer', nullable: true, example: null },
      isActive: { type: 'boolean', example: true },
      createdAt: { type: 'string', example: '2026-12-06 10:00:00' },
    },
  },
  LoginInput: {
    type: 'object',
    required: ['email', 'password'],
    properties: {
      email: { type: 'string', example: 'admin@hospital.lb' },
      password: { type: 'string', example: 'Password123!' },
    },
  },
  RegisterInput: {
    type: 'object',
    required: ['email', 'password', 'role'],
    properties: {
      email: { type: 'string', example: 'new.receptionist@hospital.lb' },
      password: { type: 'string', minLength: 8, example: 'Password123!' },
      role: { type: 'string', enum: ['Admin', 'Doctor', 'Nurse', 'Receptionist', 'Pharmacist'] },
      doctorId: { type: 'integer', nullable: true, description: 'Required for a Doctor, null for everyone else.' },
      nurseId: { type: 'integer', nullable: true, description: 'Required for a Nurse, null for everyone else.' },
    },
  },
}

// The answer most auth routes send back: { data: user }
const userResponse = {
  content: {
    'application/json': {
      schema: { type: 'object', properties: { data: { $ref: '#/components/schemas/User' } } },
    },
  },
}

export const authPaths = {
  '/auth/login': {
    post: {
      tags: ['Auth'],
      summary: 'Log in (sets the access_token and refresh_token cookies)',
      description: 'Every seeded account uses the password Password123!',
      security: [],
      requestBody: {
        required: true,
        content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginInput' } } },
      },
      responses: {
        200: { description: 'Logged in.', ...userResponse },
        400: { $ref: '#/components/responses/BadRequest' },
        401: { description: 'Wrong email or password.' },
        403: { description: 'This account is disabled.' },
      },
    },
  },
  '/auth/me': {
    get: {
      tags: ['Auth'],
      summary: 'The logged in user',
      responses: {
        200: { description: 'The current user.', ...userResponse },
        401: { $ref: '#/components/responses/Unauthorized' },
      },
    },
  },
  '/auth/refresh': {
    post: {
      tags: ['Auth'],
      summary: 'Get a new access token with the refresh_token cookie',
      security: [],
      responses: {
        200: { description: 'New cookies are set.', ...userResponse },
        401: { description: 'Missing, expired or already used refresh token.' },
      },
    },
  },
  '/auth/logout': {
    post: {
      tags: ['Auth'],
      summary: 'Log out (clears the cookies)',
      security: [],
      responses: {
        204: { description: 'Logged out.' },
      },
    },
  },
  '/auth/register': {
    post: {
      tags: ['Auth'],
      summary: 'Create a staff account (Admin only)',
      requestBody: {
        required: true,
        content: { 'application/json': { schema: { $ref: '#/components/schemas/RegisterInput' } } },
      },
      responses: {
        201: { description: 'Account created.', ...userResponse },
        400: { $ref: '#/components/responses/BadRequest' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
        409: { $ref: '#/components/responses/Conflict' },
      },
    },
  },
}