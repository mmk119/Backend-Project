const id = {
  type: 'integer',
  minimum: 1,
  maximum: 2147483647,
}

const reason = {
  type: 'string',
  minLength: 1,
  maxLength: 255,
  example: 'Medical observation',
}

const status = {
  type: 'string',
  enum: ['Active', 'Discharged'],
}

const bedProperties = {
  bedId: id,
  bedNumber: { type: 'string', example: 'A' },
  roomId: id,
  roomNumber: { type: 'string', example: '101' },
  departmentId: id,
}

export const admissionSchemas = {
  Admission: {
    type: 'object',
    properties: {
      admissionId: id,
      patientId: id,
      patientName: { type: 'string' },
      doctorId: id,
      doctorName: { type: 'string' },
      ...bedProperties,
      reason,
      status,
      admissionDate: {
        type: 'string',
        example: '2026-12-06 10:00:00',
      },
      dischargeDate: {
        type: 'string',
        nullable: true,
        example: null,
      },
    },
  },

  CreateAdmissionInput: {
    type: 'object',
    additionalProperties: false,
    required: ['patientId', 'bedId', 'doctorId', 'reason'],
    properties: {
      patientId: { ...id, example: 1 },
      bedId: { ...id, example: 2 },
      doctorId: { ...id, example: 3 },
      reason,
    },
  },

  UpdateAdmissionInput: {
    type: 'object',
    additionalProperties: false,
    minProperties: 1,
    properties: {
      bedId: id,
      doctorId: id,
      reason,
    },
    description:
      'Only Admin can change doctorId. Nurses can update reason only.',
  },

  AvailableBed: {
    type: 'object',
    properties: {
      ...bedProperties,
      roomType: { type: 'string' },
      floor: { type: 'integer', minimum: 0 },
    },
  },
}

function schemaRef(name: string) {
  return { $ref: `#/components/schemas/${name}` }
}

function responseRef(name: string) {
  return { $ref: `#/components/responses/${name}` }
}

function parameterRef(name: string) {
  return { $ref: `#/components/parameters/${name}` }
}

function queryParameter(name: string, schema: object) {
  return {
    name,
    in: 'query',
    required: false,
    schema,
  }
}

function requestBody(name: string) {
  return {
    required: true,
    content: {
      'application/json': {
        schema: schemaRef(name),
      },
    },
  }
}

function singleResponse(
  description: string,
  created = false,
) {
  return {
    description,
    headers: {
      'Cache-Control': {
        schema: { type: 'string', example: 'no-store' },
      },
      ...(created ? {
        Location: {
          schema: {
            type: 'string',
            example: '/api/admissions/1',
          },
        },
      } : {}),
    },
    content: {
      'application/json': {
        schema: {
          type: 'object',
          required: ['data'],
          properties: {
            data: schemaRef('Admission'),
          },
        },
      },
    },
  }
}

function listResponse(name: string) {
  return {
    description: 'Paginated results from a consistent database snapshot.',
    content: {
      'application/json': {
        schema: {
          type: 'object',
          required: ['data', 'pagination'],
          properties: {
            data: {
              type: 'array',
              items: schemaRef(name),
            },
            pagination: schemaRef('Pagination'),
          },
        },
      },
    },
  }
}

const commonErrors = {
  400: responseRef('BadRequest'),
  401: responseRef('Unauthorized'),
  403: responseRef('Forbidden'),
  500: {
    description: 'Unexpected internal server error.',
    content: {
      'application/json': {
        schema: schemaRef('Error'),
      },
    },
  },
}

const writeErrors = {
  ...commonErrors,
  404: responseRef('NotFound'),
  409: responseRef('Conflict'),
  413: {
    description: 'Request body is too large.',
    content: {
      'application/json': {
        schema: schemaRef('Error'),
      },
    },
  },
}

const protectedOperation = {
  tags: ['Admissions'],
  security: [{ cookieAuth: [] }],
}

const admissionFilters = [
  queryParameter('page', {
    ...id,
    maximum: 1000000,
    default: 1,
  }),
  parameterRef('Limit'),
  ...[
    'patientId',
    'doctorId',
    'bedId',
    'roomId',
    'departmentId',
  ].map((name) => queryParameter(name, id)),
  queryParameter('status', status),
  queryParameter('search', {
    type: 'string',
    minLength: 1,
    maxLength: 100,
  }),
  queryParameter('from', {
    type: 'string',
    format: 'date',
  }),
  queryParameter('to', {
    type: 'string',
    format: 'date',
  }),
  queryParameter('sort', {
    type: 'string',
    enum: ['admissionId', 'admissionDate', 'dischargeDate'],
    default: 'admissionDate',
  }),
  queryParameter('order', {
    type: 'string',
    enum: ['asc', 'desc'],
    default: 'desc',
  }),
]

export const admissionPaths = {
  '/admissions': {
    get: {
      ...protectedOperation,
      operationId: 'listAdmissions',
      summary: 'List hospital admissions',
      description:
        'Admin, Receptionist, Nurse and Doctor. ' +
        'Doctors only receive their own admissions. ' +
        'Supports pagination, search, sorting and date filters.',
      parameters: admissionFilters,
      responses: {
        200: listResponse('Admission'),
        ...commonErrors,
      },
    },

    post: {
      ...protectedOperation,
      operationId: 'createAdmission',
      summary: 'Admit a patient',
      description:
        'Admin, Receptionist or Doctor for their own patients. ' +
        'The assigned doctor must be active. ' +
        'A patient and bed cannot have multiple active admissions. ' +
        'Admission time is generated by the database.',
      requestBody: requestBody('CreateAdmissionInput'),
      responses: {
        201: singleResponse('Patient admitted successfully.', true),
        ...writeErrors,
      },
    },
  },

  '/admissions/{id}': {
    get: {
      ...protectedOperation,
      operationId: 'getAdmission',
      summary: 'Get admission details',
      description:
        'Admin, Receptionist, Nurse or assigned Doctor.',
      parameters: [parameterRef('Id')],
      responses: {
        200: singleResponse('Admission found.'),
        ...commonErrors,
        404: responseRef('NotFound'),
      },
    },

    put: {
      ...protectedOperation,
      operationId: 'updateAdmission',
      summary: 'Update an active admission',
      description:
        'Admin, assigned Doctor or Nurse. ' +
        'Only Admin can change the doctor. ' +
        'Nurses can update the reason only. ' +
        'Patient identity and dates are immutable.',
      parameters: [parameterRef('Id')],
      requestBody: requestBody('UpdateAdmissionInput'),
      responses: {
        200: singleResponse('Admission updated.'),
        ...writeErrors,
      },
    },

    delete: {
      ...protectedOperation,
      operationId: 'deleteAdmission',
      summary: 'Delete a mistaken active admission',
      description:
        'Admin only. Discharged admissions cannot be deleted. ' +
        'Use discharge for normal hospital exits.',
      parameters: [parameterRef('Id')],
      responses: {
        204: { description: 'Admission deleted. No response body.' },
        ...writeErrors,
      },
    },
  },

  '/admissions/{id}/discharge': {
    post: {
      ...protectedOperation,
      operationId: 'dischargeAdmission',
      summary: 'Discharge a patient',
      description:
        'Admin or assigned Doctor. ' +
        'Discharge time is generated by the server. ' +
        'Releases the bed and preserves admission history.',
      parameters: [parameterRef('Id')],
      requestBody: {
        required: false,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              additionalProperties: false,
            },
          },
        },
      },
      responses: {
        200: singleResponse('Patient discharged successfully.'),
        ...writeErrors,
      },
    },
  },

  '/admissions/available-beds': {
    get: {
      ...protectedOperation,
      operationId: 'listAvailableBeds',
      summary: 'Find available hospital beds',
      description:
        'Admin, Receptionist, Nurse and Doctor. ' +
        'Availability is calculated from active admissions. ' +
        'Listing a bed does not reserve it.',
      parameters: [
        queryParameter('page', {
          ...id,
          maximum: 1000000,
          default: 1,
        }),
        parameterRef('Limit'),
        queryParameter('roomId', id),
        queryParameter('departmentId', id),
      ],
      responses: {
        200: listResponse('AvailableBed'),
        ...commonErrors,
      },
    },
  },
}