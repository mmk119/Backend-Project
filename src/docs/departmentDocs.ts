// Swagger docs for /api/departments.
// Roles: every logged in role can read. Only the Admin creates, updates and deletes.

export const departmentSchemas = {
  Department: {
    type: 'object',
    properties: {
      departmentId: { type: 'integer', example: 1 },
      departmentName: { type: 'string', example: 'Cardiology' },
      location: { type: 'string', example: 'Floor 2, Block A' },
      headDoctorId: { type: 'integer', nullable: true, example: 1 },
      headDoctorName: { type: 'string', nullable: true, example: 'Karim Haddad' },
    },
  },
  DepartmentInput: {
    type: 'object',
    required: ['departmentName', 'location'],
    description: 'A new department has no head doctor yet: set it later with PUT.',
    properties: {
      departmentName: { type: 'string', minLength: 2, maxLength: 100, example: 'Oncology' },
      location: { type: 'string', minLength: 2, maxLength: 100, example: 'Floor 5, Block A' },
    },
  },
  DepartmentUpdate: {
    type: 'object',
    description: 'Send only what changes. The head doctor must work in this department.',
    properties: {
      departmentName: { type: 'string', minLength: 2, maxLength: 100 },
      location: { type: 'string', minLength: 2, maxLength: 100 },
      headDoctorId: { type: 'integer', nullable: true, example: 2 },
    },
  },
}

// { data: department }
const oneDepartment = {
  content: {
    'application/json': {
      schema: { type: 'object', properties: { data: { $ref: '#/components/schemas/Department' } } },
    },
  },
}

export const departmentPaths = {
  '/departments': {
    get: {
      tags: ['Departments'],
      summary: 'List departments (search, sort, pages)',
      parameters: [
        { $ref: '#/components/parameters/Page' },
        { $ref: '#/components/parameters/Limit' },
        { name: 'search', in: 'query', description: 'Part of the department name.', schema: { type: 'string' } },
        {
          name: 'sort',
          in: 'query',
          schema: { type: 'string', enum: ['departmentId', 'departmentName'], default: 'departmentId' },
        },
        { $ref: '#/components/parameters/Order' },
      ],
      responses: {
        200: {
          description: 'One page of departments.',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  data: { type: 'array', items: { $ref: '#/components/schemas/Department' } },
                  pagination: { $ref: '#/components/schemas/Pagination' },
                },
              },
            },
          },
        },
        400: { $ref: '#/components/responses/BadRequest' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
      },
    },
    post: {
      tags: ['Departments'],
      summary: 'Create a department (Admin)',
      requestBody: {
        required: true,
        content: { 'application/json': { schema: { $ref: '#/components/schemas/DepartmentInput' } } },
      },
      responses: {
        201: { description: 'Created. The Location header has the new URL.', ...oneDepartment },
        400: { $ref: '#/components/responses/BadRequest' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
        409: { description: 'Department already exists.' },
      },
    },
  },
  '/departments/{id}': {
    parameters: [{ $ref: '#/components/parameters/Id' }],
    get: {
      tags: ['Departments'],
      summary: 'Get one department',
      responses: {
        200: { description: 'The department.', ...oneDepartment },
        400: { $ref: '#/components/responses/BadRequest' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
        404: { $ref: '#/components/responses/NotFound' },
      },
    },
    put: {
      tags: ['Departments'],
      summary: 'Update a department or set its head doctor (Admin)',
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/DepartmentUpdate' },
            example: { location: 'Floor 6, Block A' },
          },
        },
      },
      responses: {
        200: { description: 'The updated department.', ...oneDepartment },
        400: { $ref: '#/components/responses/BadRequest' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
        404: { $ref: '#/components/responses/NotFound' },
        409: { description: 'Duplicate name, head doctor from another department, or already head elsewhere.' },
      },
    },
    delete: {
      tags: ['Departments'],
      summary: 'Delete a department (Admin, only one with no doctors, nurses or rooms)',
      responses: {
        204: { description: 'Deleted.' },
        400: { $ref: '#/components/responses/BadRequest' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
        404: { $ref: '#/components/responses/NotFound' },
        409: { description: 'The department is still used by doctors, nurses or rooms.' },
      },
    },
  },
}
