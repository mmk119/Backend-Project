// Swagger docs for /api/doctors.
// Roles: every logged in role can read. Only the Admin creates, updates and deletes.

const doctorProperties = {
  fullName: { type: 'string', minLength: 2, maxLength: 100, example: 'Omar Fakhoury' },
  specialization: { type: 'string', minLength: 2, maxLength: 100, example: 'Oncologist' },
  email: { type: 'string', example: 'o.fakhoury@hospital.lb', description: 'Saved in lowercase.' },
  contactNumber: { type: 'string', example: '+961 3 555 666' },
  consultationFee: { type: 'number', minimum: 0, example: 75.5, description: 'At most 2 decimals.' },
  departmentId: { type: 'integer', example: 1 },
}

export const doctorSchemas = {
  Doctor: {
    type: 'object',
    properties: {
      doctorId: { type: 'integer', example: 1 },
      ...doctorProperties,
      departmentName: { type: 'string', example: 'Cardiology' },
      isActive: { type: 'boolean', example: true },
    },
  },
  DoctorInput: {
    type: 'object',
    required: ['fullName', 'specialization', 'email', 'contactNumber', 'consultationFee', 'departmentId'],
    description: 'A new doctor is always active.',
    properties: doctorProperties,
  },
  DoctorUpdate: {
    type: 'object',
    description: 'Send only what changes. To deactivate a doctor who left, send { "isActive": false }.',
    properties: { ...doctorProperties, isActive: { type: 'boolean' } },
  },
}

// { data: doctor }
const oneDoctor = {
  content: {
    'application/json': {
      schema: { type: 'object', properties: { data: { $ref: '#/components/schemas/Doctor' } } },
    },
  },
}

export const doctorPaths = {
  '/doctors': {
    get: {
      tags: ['Doctors'],
      summary: 'List doctors (search, filters, sort, pages)',
      parameters: [
        { $ref: '#/components/parameters/Page' },
        { $ref: '#/components/parameters/Limit' },
        { name: 'search', in: 'query', description: 'Part of the full name.', schema: { type: 'string' } },
        { name: 'departmentId', in: 'query', schema: { type: 'integer' } },
        { name: 'specialization', in: 'query', schema: { type: 'string' } },
        { name: 'isActive', in: 'query', schema: { type: 'string', enum: ['true', 'false'] } },
        {
          name: 'sort',
          in: 'query',
          schema: { type: 'string', enum: ['doctorId', 'fullName', 'consultationFee'], default: 'doctorId' },
        },
        { $ref: '#/components/parameters/Order' },
      ],
      responses: {
        200: {
          description: 'One page of doctors.',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  data: { type: 'array', items: { $ref: '#/components/schemas/Doctor' } },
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
      tags: ['Doctors'],
      summary: 'Create a doctor (Admin)',
      requestBody: {
        required: true,
        content: { 'application/json': { schema: { $ref: '#/components/schemas/DoctorInput' } } },
      },
      responses: {
        201: { description: 'Created. The Location header has the new URL.', ...oneDoctor },
        400: { $ref: '#/components/responses/BadRequest' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
        404: { description: 'Department not found.' },
        409: { description: 'Doctor email already exists.' },
      },
    },
  },
  '/doctors/{id}': {
    parameters: [{ $ref: '#/components/parameters/Id' }],
    get: {
      tags: ['Doctors'],
      summary: 'Get one doctor',
      responses: {
        200: { description: 'The doctor.', ...oneDoctor },
        400: { $ref: '#/components/responses/BadRequest' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
        404: { $ref: '#/components/responses/NotFound' },
      },
    },
    put: {
      tags: ['Doctors'],
      summary: 'Update or deactivate a doctor (Admin)',
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/DoctorUpdate' },
            example: { consultationFee: 90 },
          },
        },
      },
      responses: {
        200: { description: 'The updated doctor.', ...oneDoctor },
        400: { $ref: '#/components/responses/BadRequest' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
        404: { $ref: '#/components/responses/NotFound' },
        409: { description: 'Duplicate email, or moving a head doctor to another department.' },
      },
    },
    delete: {
      tags: ['Doctors'],
      summary: 'Delete a doctor added by mistake (Admin). A doctor with history must be deactivated instead.',
      responses: {
        204: { description: 'Deleted, with their schedules and login account.' },
        400: { $ref: '#/components/responses/BadRequest' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
        404: { $ref: '#/components/responses/NotFound' },
        409: { description: 'The doctor has appointments or admissions.' },
      },
    },
  },
}
