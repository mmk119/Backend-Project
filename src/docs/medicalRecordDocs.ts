// Swagger docs for /api/medical-records.
// Roles: read Admin, Nurse, Doctor (own only). Create and update Admin, Doctor (own only). Delete Admin.

export const medicalRecordSchemas = {
  MedicalRecord: {
    type: 'object',
    properties: {
      recordId: { type: 'integer', example: 1 },
      appointmentId: { type: 'integer', example: 1 },
      patientId: { type: 'integer', example: 1 },
      patientName: { type: 'string', example: 'Ahmad Saleh' },
      doctorId: { type: 'integer', example: 1 },
      doctorName: { type: 'string', example: 'Karim Haddad' },
      appointmentDateTime: { type: 'string', example: '2026-10-08T09:00' },
      diagnosis: { type: 'string', example: 'Stable angina' },
      treatment: { type: 'string', nullable: true, example: 'Medication and lifestyle changes' },
      notes: { type: 'string', nullable: true, example: null },
      dateRecorded: { type: 'string', example: '2026-10-08T09:30' },
    },
  },
  MedicalRecordInput: {
    type: 'object',
    required: ['appointmentId', 'diagnosis'],
    description: 'Only for a Completed appointment, one record per appointment. The date is set by the server.',
    properties: {
      appointmentId: { type: 'integer', example: 22 },
      diagnosis: { type: 'string', minLength: 2, maxLength: 255, example: 'Seasonal flu' },
      treatment: { type: 'string', nullable: true, maxLength: 2000, example: 'Rest and fluids' },
      notes: { type: 'string', nullable: true, maxLength: 2000 },
    },
  },
  MedicalRecordUpdate: {
    type: 'object',
    description: "Send only what changes. A record can't be moved to another appointment.",
    properties: {
      diagnosis: { type: 'string', minLength: 2, maxLength: 255 },
      treatment: { type: 'string', nullable: true, maxLength: 2000 },
      notes: { type: 'string', nullable: true, maxLength: 2000 },
    },
  },
}

// { data: record }
const oneRecord = {
  content: {
    'application/json': {
      schema: { type: 'object', properties: { data: { $ref: '#/components/schemas/MedicalRecord' } } },
    },
  },
}

export const medicalRecordPaths = {
  '/medical-records': {
    get: {
      tags: ['Medical Records'],
      summary: 'List medical records (a doctor only gets their own)',
      parameters: [
        { $ref: '#/components/parameters/Page' },
        { $ref: '#/components/parameters/Limit' },
        { name: 'search', in: 'query', description: 'Part of the diagnosis.', schema: { type: 'string' } },
        { name: 'patientId', in: 'query', schema: { type: 'integer' } },
        { name: 'doctorId', in: 'query', schema: { type: 'integer' } },
        { name: 'from', in: 'query', description: 'Written from this day (YYYY-MM-DD).', schema: { type: 'string', format: 'date' } },
        { name: 'to', in: 'query', description: 'Until this day, included.', schema: { type: 'string', format: 'date' } },
        {
          name: 'sort',
          in: 'query',
          schema: { type: 'string', enum: ['dateRecorded', 'recordId'], default: 'dateRecorded' },
        },
        { name: 'order', in: 'query', schema: { type: 'string', enum: ['asc', 'desc'], default: 'desc' } },
      ],
      responses: {
        200: {
          description: 'One page of medical records, newest first.',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  data: { type: 'array', items: { $ref: '#/components/schemas/MedicalRecord' } },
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
      tags: ['Medical Records'],
      summary: 'Write the record of a completed visit (Admin, or the doctor of that appointment)',
      requestBody: {
        required: true,
        content: { 'application/json': { schema: { $ref: '#/components/schemas/MedicalRecordInput' } } },
      },
      responses: {
        201: { description: 'Created. The Location header has the new URL.', ...oneRecord },
        400: { $ref: '#/components/responses/BadRequest' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { description: "A doctor writing a record for another doctor's appointment." },
        404: { description: 'Appointment not found.' },
        409: { description: 'The appointment is not completed, or it already has a record.' },
      },
    },
  },
  '/medical-records/{id}': {
    parameters: [{ $ref: '#/components/parameters/Id' }],
    get: {
      tags: ['Medical Records'],
      summary: 'Get one medical record',
      responses: {
        200: { description: 'The record.', ...oneRecord },
        400: { $ref: '#/components/responses/BadRequest' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { description: "Not allowed, or a doctor asking for another doctor's record." },
        404: { $ref: '#/components/responses/NotFound' },
      },
    },
    put: {
      tags: ['Medical Records'],
      summary: 'Update the diagnosis, treatment or notes (Admin, or the doctor of the record)',
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/MedicalRecordUpdate' },
            example: { notes: 'Call back in 3 days' },
          },
        },
      },
      responses: {
        200: { description: 'The updated record.', ...oneRecord },
        400: { $ref: '#/components/responses/BadRequest' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { description: "Not allowed, or a doctor changing another doctor's record." },
        404: { $ref: '#/components/responses/NotFound' },
      },
    },
    delete: {
      tags: ['Medical Records'],
      summary: 'Delete a record made by mistake (Admin). Its prescriptions are deleted with it.',
      responses: {
        204: { description: 'Deleted.' },
        400: { $ref: '#/components/responses/BadRequest' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
        404: { $ref: '#/components/responses/NotFound' },
      },
    },
  },
}
