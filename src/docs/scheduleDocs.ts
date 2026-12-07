// Swagger docs for /api/doctor-schedules.
// Roles: every logged in role can read. Only the Admin creates, updates and deletes.

const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

const scheduleProperties = {
  doctorId: { type: 'integer', example: 1 },
  dayOfWeek: { type: 'string', enum: days },
  startTime: { type: 'string', example: '08:00', description: 'HH:MM' },
  endTime: { type: 'string', example: '12:30', description: 'HH:MM, after startTime' },
}

export const scheduleSchemas = {
  Schedule: {
    type: 'object',
    properties: {
      scheduleId: { type: 'integer', example: 1 },
      doctorId: { type: 'integer', example: 1 },
      doctorName: { type: 'string', example: 'Karim Haddad' },
      dayOfWeek: { type: 'string', enum: days },
      startTime: { type: 'string', example: '12:00' },
      endTime: { type: 'string', example: '15:00' },
    },
  },
  ScheduleInput: {
    type: 'object',
    required: ['doctorId', 'dayOfWeek', 'startTime', 'endTime'],
    description: "Shifts of the same doctor on the same day can't overlap (touching is fine).",
    properties: scheduleProperties,
  },
  ScheduleUpdate: {
    type: 'object',
    description: 'Send only what changes. The end must still be after the start.',
    properties: scheduleProperties,
  },
}

// { data: schedule }
const oneSchedule = {
  content: {
    'application/json': {
      schema: { type: 'object', properties: { data: { $ref: '#/components/schemas/Schedule' } } },
    },
  },
}

export const schedulePaths = {
  '/doctor-schedules': {
    get: {
      tags: ['Doctor Schedules'],
      summary: 'List shifts (by doctor, then day, then start time)',
      parameters: [
        { $ref: '#/components/parameters/Page' },
        { $ref: '#/components/parameters/Limit' },
        { name: 'doctorId', in: 'query', schema: { type: 'integer' } },
        { name: 'dayOfWeek', in: 'query', schema: { type: 'string', enum: days } },
      ],
      responses: {
        200: {
          description: 'One page of shifts.',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  data: { type: 'array', items: { $ref: '#/components/schemas/Schedule' } },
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
      tags: ['Doctor Schedules'],
      summary: 'Add a shift (Admin)',
      requestBody: {
        required: true,
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ScheduleInput' } } },
      },
      responses: {
        201: { description: 'Created. The Location header has the new URL.', ...oneSchedule },
        400: { $ref: '#/components/responses/BadRequest' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
        404: { description: 'Doctor not found.' },
        409: { description: 'Doctor schedules cannot overlap.' },
      },
    },
  },
  '/doctor-schedules/{id}': {
    parameters: [{ $ref: '#/components/parameters/Id' }],
    get: {
      tags: ['Doctor Schedules'],
      summary: 'Get one shift',
      responses: {
        200: { description: 'The shift.', ...oneSchedule },
        400: { $ref: '#/components/responses/BadRequest' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
        404: { $ref: '#/components/responses/NotFound' },
      },
    },
    put: {
      tags: ['Doctor Schedules'],
      summary: 'Change a shift (Admin)',
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ScheduleUpdate' },
            example: { endTime: '16:45' },
          },
        },
      },
      responses: {
        200: { description: 'The updated shift.', ...oneSchedule },
        400: { $ref: '#/components/responses/BadRequest' },
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
        404: { $ref: '#/components/responses/NotFound' },
        409: { description: 'Doctor schedules cannot overlap.' },
      },
    },
    delete: {
      tags: ['Doctor Schedules'],
      summary: 'Remove a shift (Admin)',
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
