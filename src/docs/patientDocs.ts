// Swagger docs for /api/patients.
// Roles: read Admin, Receptionist, Doctor, Nurse. Create and update Admin, Receptionist. Delete Admin.

export const patientSchemas = {
  Patient: {
    type: 'object',
    properties: {
      patientId: { type: 'integer', example: 12 },
      fullName: { type: 'string', example: 'Ahmad Saleh' },
      dob: { type: 'string', format: 'date', example: '1990-05-14' },
      gender: { type: 'string', enum: ['Male', 'Female'] },
      address: { type: 'string', nullable: true, example: 'Tyre, Lebanon' },
      contactNumber: { type: 'string', example: '+961 70 123 456' },
      insuranceProvider: { type: 'string', nullable: true, example: null },
      insurancePolicyNumber: { type: 'string', nullable: true, example: null },
      emergencyContactName: { type: 'string', nullable: true, example: null },
      emergencyContactPhone: { type: 'string', nullable: true, example: null },
      allergies: { type: 'string', nullable: true, example: 'Penicillin' },
    },
  },
  PatientInput: {
    type: 'object',
    required: ['fullName', 'dob', 'gender', 'contactNumber'],
    properties: {
      fullName: { type: 'string', minLength: 2, maxLength: 100, example: 'Ahmad Saleh' },
      dob: { type: 'string', format: 'date', example: '1990-05-14', description: 'Cannot be in the future.' },
      gender: { type: 'string', enum: ['Male', 'Female'] },
      contactNumber: { type: 'string', example: '+961 70 123 456' },
      address: { type: 'string', nullable: true, maxLength: 255 },
      insuranceProvider: { type: 'string', nullable: true, maxLength: 100 },
      insurancePolicyNumber: { type: 'string', nullable: true, maxLength: 50 },
      emergencyContactName: { type: 'string', nullable: true, maxLength: 100 },
      emergencyContactPhone: { type: 'string', nullable: true },
      allergies: { type: 'string', nullable: true, maxLength: 255 },
    },
  },
}

// { data: patient }
const onePatient = {
  content: {
    'application/json': {
      schema: { type: 'object', properties: { data: { $ref: '#/components/schemas/Patient' } } },
    },
  },
}

export const patientPaths = {
  '/patients': {
    get: {
      tags: ['Patients'],
      summary: 'List patients (search, filter, sort, pages)',
      parameters: [
        { $ref: '#/components/parameters/Page' },
        { $ref: '#/components/parameters/Limit' },
        { name: 'search', in: 'query', description: 'Part of the full name.', schema: { type: 'string' } },
        { name: 'gender', in: 'query', schema: { type: 'string', enum: ['Male', 'Female'] } },
        { name: 'sort', in: 'query', schema: { type: 'string', enum: ['patientId', 'fullName', 'dob'], default: 'patientId' } },
        { $ref: '#/components/parameters/Order' },
      ],
      responses: {
        200: {
          description: 'One page of patients.',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  data: { type: 'array', items: { $ref: '#/components/schemas/Patient' } },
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
      tags: ['Patients'],
      summary: 'Create a patient',
      requestBody: {
        required: true,
        content: { 'application/json': { schema: { $ref: '#/components/schemas/PatientInput' } } },
      },
      responses: {
        201: { description: 'Created. The Location header has the new URL.', ...onePatient },
        400: { $ref: '#/components/responses/BadRequest' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
        409: { $ref: '#/components/responses/Conflict' },
      },
    },
  },
  '/patients/{id}': {
    parameters: [{ $ref: '#/components/parameters/Id' }],
    get: {
      tags: ['Patients'],
      summary: 'Get one patient',
      responses: {
        200: { description: 'The patient.', ...onePatient },
        400: { $ref: '#/components/responses/BadRequest' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
        404: { $ref: '#/components/responses/NotFound' },
      },
    },
    put: {
      tags: ['Patients'],
      summary: 'Update a patient (send only the fields that change)',
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/PatientInput' },
            example: { contactNumber: '+961 71 999 888' },
          },
        },
      },
      responses: {
        200: { description: 'The updated patient.', ...onePatient },
        400: { $ref: '#/components/responses/BadRequest' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
        404: { $ref: '#/components/responses/NotFound' },
        409: { $ref: '#/components/responses/Conflict' },
      },
    },
    delete: {
      tags: ['Patients'],
      summary: 'Delete a patient (only one with no history)',
      responses: {
        204: { description: 'Deleted.' },
        400: { $ref: '#/components/responses/BadRequest' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
        404: { $ref: '#/components/responses/NotFound' },
        409: { $ref: '#/components/responses/Conflict' },
      },
    },
  },
}