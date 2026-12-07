// Swagger docs for /api/prescriptions.
// Roles: read Admin, Nurse, Pharmacist, Doctor (own only).
// Create, update and delete Admin, Doctor (own records only).

const prescriptionProperties = {
  itemId: { type: 'integer', example: 2, description: 'Must be a medicine from the inventory.' },
  dosage: { type: 'string', minLength: 1, maxLength: 50, example: '500 mg' },
  frequency: { type: 'string', minLength: 1, maxLength: 50, example: 'Every 6 hours' },
  durationDays: { type: 'integer', minimum: 1, maximum: 365, example: 5 },
  instructions: { type: 'string', nullable: true, maxLength: 255, example: 'After meals' },
}

export const prescriptionSchemas = {
  Prescription: {
    type: 'object',
    properties: {
      prescriptionId: { type: 'integer', example: 1 },
      recordId: { type: 'integer', example: 1 },
      ...prescriptionProperties,
      medicineName: { type: 'string', example: 'Paracetamol 500 mg' },
      patientId: { type: 'integer', example: 1 },
      patientName: { type: 'string', example: 'Ahmad Saleh' },
      doctorId: { type: 'integer', example: 1 },
      doctorName: { type: 'string', example: 'Karim Haddad' },
    },
  },
  PrescriptionInput: {
    type: 'object',
    required: ['recordId', 'itemId', 'dosage', 'frequency', 'durationDays'],
    description: 'The same medicine only once per visit.',
    properties: {
      recordId: { type: 'integer', example: 2 },
      ...prescriptionProperties,
    },
  },
  PrescriptionUpdate: {
    type: 'object',
    description: "Send only what changes. A prescription can't be moved to another visit.",
    properties: prescriptionProperties,
  },
}

// { data: prescription }
const onePrescription = {
  content: {
    'application/json': {
      schema: { type: 'object', properties: { data: { $ref: '#/components/schemas/Prescription' } } },
    },
  },
}

export const prescriptionPaths = {
  '/prescriptions': {
    get: {
      tags: ['Prescriptions'],
      summary: 'List prescriptions (a doctor only gets their own)',
      parameters: [
        { $ref: '#/components/parameters/Page' },
        { $ref: '#/components/parameters/Limit' },
        { name: 'recordId', in: 'query', schema: { type: 'integer' } },
        { name: 'itemId', in: 'query', schema: { type: 'integer' } },
        { name: 'doctorId', in: 'query', schema: { type: 'integer' } },
        { $ref: '#/components/parameters/Order' },
      ],
      responses: {
        200: {
          description: 'One page of prescriptions.',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  data: { type: 'array', items: { $ref: '#/components/schemas/Prescription' } },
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
      tags: ['Prescriptions'],
      summary: 'Prescribe a medicine in a visit (Admin, or the doctor of that record)',
      requestBody: {
        required: true,
        content: { 'application/json': { schema: { $ref: '#/components/schemas/PrescriptionInput' } } },
      },
      responses: {
        201: { description: 'Created. The Location header has the new URL.', ...onePrescription },
        400: { $ref: '#/components/responses/BadRequest' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { description: "A doctor prescribing in another doctor's record." },
        404: { description: 'Medical record not found.' },
        409: { description: 'Not a medicine, or the medicine is already prescribed in this visit.' },
      },
    },
  },
  '/prescriptions/{id}': {
    parameters: [{ $ref: '#/components/parameters/Id' }],
    get: {
      tags: ['Prescriptions'],
      summary: 'Get one prescription',
      responses: {
        200: { description: 'The prescription.', ...onePrescription },
        400: { $ref: '#/components/responses/BadRequest' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { description: "Not allowed, or a doctor asking for another doctor's prescription." },
        404: { $ref: '#/components/responses/NotFound' },
      },
    },
    put: {
      tags: ['Prescriptions'],
      summary: 'Change the medicine or how to take it (Admin, or the doctor of the record)',
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/PrescriptionUpdate' },
            example: { dosage: '1 g' },
          },
        },
      },
      responses: {
        200: { description: 'The updated prescription.', ...onePrescription },
        400: { $ref: '#/components/responses/BadRequest' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { description: "Not allowed, or a doctor changing another doctor's prescription." },
        404: { $ref: '#/components/responses/NotFound' },
        409: { description: 'Not a medicine, or the medicine is already prescribed in this visit.' },
      },
    },
    delete: {
      tags: ['Prescriptions'],
      summary: 'Remove a prescription (Admin, or the doctor of the record)',
      responses: {
        204: { description: 'Deleted.' },
        400: { $ref: '#/components/responses/BadRequest' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { description: "Not allowed, or a doctor removing another doctor's prescription." },
        404: { $ref: '#/components/responses/NotFound' },
      },
    },
  },
}
