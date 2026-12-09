// The pieces every module reuses in its docs: how login works, the error shape,
// the pagination shape, the common query parameters and the common error responses.
// A module points to them with $ref instead of writing them again.

export const securitySchemes = {
  // After POST /auth/login the server sets the access_token cookie,
  // and the browser sends it back by itself with every request.
  cookieAuth: {
    type: 'apiKey',
    in: 'cookie',
    name: 'access_token',
  },
}

export const sharedSchemas = {
  Error: {
    type: 'object',
    properties: {
      error: { type: 'string', example: 'Validation failed.' },
      details: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            field: { type: 'string', example: 'fullName' },
            message: { type: 'string', example: 'Too small: expected string to have >=2 characters' },
          },
        },
      },
    },
  },
  Pagination: {
    type: 'object',
    properties: {
      total: { type: 'integer', example: 42 },
      page: { type: 'integer', example: 1 },
      limit: { type: 'integer', example: 10 },
      totalPages: { type: 'integer', example: 5 },
    },
  },
}

export const sharedParameters = {
  Id: { name: 'id', in: 'path', required: true, schema: { type: 'integer', minimum: 1 } },
  Page: { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
  Limit: { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 10 } },
  Order: { name: 'order', in: 'query', schema: { type: 'string', enum: ['asc', 'desc'], default: 'asc' } },
}

// A small helper so each error response is one line below
function errorResponse(description: string): object {
  return {
    description,
    content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
  }
}

export const sharedResponses = {
  BadRequest: errorResponse('The request is wrong (bad JSON, missing or invalid fields, unknown fields).'),
  Unauthorized: errorResponse('Not logged in, or the login expired.'),
  Forbidden: errorResponse('Logged in, but this role is not allowed to do this.'),
  NotFound: errorResponse('Not found.'),
  Conflict: errorResponse('The request is fine, but the data says no (duplicate, booked, in use).'),
}