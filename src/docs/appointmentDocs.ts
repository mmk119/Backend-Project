// Swagger docs for /api/appointments.
// Roles: read Admin, Receptionist, Nurse, Doctor (own only). Book Admin, Receptionist.
// Update Admin, Receptionist, Doctor (status of own only). Delete Admin.

const statuses = ['Scheduled', 'Completed', 'Cancelled', 'NoShow']

export const appointmentSchemas = {
  Appointment: {
    type: 'object',
    properties: {
      appointmentId: { type: 'integer', example: 26 },
      patientId: { type: 'integer', example: 12 },
      patientName: { type: 'string', example: 'Ahmad Saleh' },
      doctorId: { type: 'integer', example: 1 },
      doctorName: { type: 'string', example: 'Karim Haddad' },
      appointmentDateTime: { type: 'string', example: '2026-12-07T13:00' },
      status: { type: 'string', enum: statuses },
      reason: { type: 'string', nullable: true, example: 'Chest check' },
    },
  },
  AppointmentInput: {
    type: 'object',
    required: ['patientId', 'doctorId', 'appointmentDateTime'],
    properties: {
      patientId: { type: 'integer', example: 12 },
      doctorId: { type: 'integer', example: 1 },
      appointmentDateTime: {
        type: 'string',
        example: '2026-12-07T13:00',
        description: 'Local time, in the future, inside the doctor shift.',
      },
      reason: { type: 'string', nullable: true, maxLength: 255, example: 'Chest check' },
    },
  },
  AppointmentUpdate: {
    type: 'object',
    description: 'Send only what changes. A doctor can only send status.',
    properties: {
      doctorId: { type: 'integer' },
      appointmentDateTime: { type: 'string', example: '2026-12-07T14:00' },
      status: { type: 'string', enum: statuses },
      reason: { type: 'string', nullable: true },
    },
  },
}

// { data: appointment }
const oneAppointment = {
  content: {
    'application/json': {
      schema: { type: 'object', properties: { data: { $ref: '#/components/schemas/Appointment' } } },
    },
  },
}

export const appointmentPaths = {
  '/appointments': {
    get: {
      tags: ['Appointments'],
      summary: 'List appointments (a doctor only gets their own)',
      parameters: [
        { $ref: '#/components/parameters/Page' },
        { $ref: '#/components/parameters/Limit' },
        { name: 'status', in: 'query', schema: { type: 'string', enum: statuses } },
        { name: 'doctorId', in: 'query', schema: { type: 'integer' } },
        { name: 'patientId', in: 'query', schema: { type: 'integer' } },
        { name: 'from', in: 'query', description: 'From this day (YYYY-MM-DD).', schema: { type: 'string', format: 'date' } },
        { name: 'to', in: 'query', description: 'Until this day, included.', schema: { type: 'string', format: 'date' } },
        {
          name: 'sort',
          in: 'query',
          schema: { type: 'string', enum: ['appointmentDateTime', 'appointmentId'], default: 'appointmentDateTime' },
        },
        { $ref: '#/components/parameters/Order' },
      ],
      responses: {
        200: {
          description: 'One page of appointments.',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  data: { type: 'array', items: { $ref: '#/components/schemas/Appointment' } },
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
      tags: ['Appointments'],
      summary: 'Book an appointment (the status starts as Scheduled)',
      requestBody: {
        required: true,
        content: { 'application/json': { schema: { $ref: '#/components/schemas/AppointmentInput' } } },
      },
      responses: {
        201: { description: 'Booked. The Location header has the new URL.', ...oneAppointment },
        400: { $ref: '#/components/responses/BadRequest' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
        404: { description: 'Doctor or patient not found.' },
        409: { description: 'Doctor not active, outside the shift, or already booked at this time.' },
      },
    },
  },
  '/appointments/{id}': {
    parameters: [{ $ref: '#/components/parameters/Id' }],
    get: {
      tags: ['Appointments'],
      summary: 'Get one appointment',
      responses: {
        200: { description: 'The appointment.', ...oneAppointment },
        400: { $ref: '#/components/responses/BadRequest' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { description: "A doctor asking for another doctor's appointment." },
        404: { $ref: '#/components/responses/NotFound' },
      },
    },
    put: {
      tags: ['Appointments'],
      summary: 'Reschedule, cancel or mark the result (send only what changes)',
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/AppointmentUpdate' },
            example: { status: 'Completed' },
          },
        },
      },
      responses: {
        200: { description: 'The updated appointment.', ...oneAppointment },
        400: { $ref: '#/components/responses/BadRequest' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { description: "Not allowed, or a doctor changing someone else's appointment or more than the status." },
        404: { $ref: '#/components/responses/NotFound' },
        409: { description: 'Already finished, or the new time is outside the shift or booked.' },
      },
    },
    delete: {
      tags: ['Appointments'],
      summary: 'Delete an appointment (only to fix mistakes; to cancel, use PUT with status Cancelled)',
      responses: {
        204: { description: 'Deleted.' },
        400: { $ref: '#/components/responses/BadRequest' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
        404: { $ref: '#/components/responses/NotFound' },
        409: { description: 'It has a medical record, so it cannot be deleted.' },
      },
    },
  },
}