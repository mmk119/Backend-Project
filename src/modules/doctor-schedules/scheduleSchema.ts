// Doctor schedules schema: the rules for the data a client can send.
// One schedule row = one shift: a doctor, a day, a start time and an end time.

import { z } from 'zod'
import { paginationSchema, timeSchema } from '../../common/schemas'

const entityId = z.number().int().positive().max(2147483647)

// An id sent in the URL arrives as text like "3": only digits, then turned into a number
const queryId = z
  .string()
  .regex(/^\d+$/, 'Must be a positive whole number.')
  .transform(Number)
  .pipe(entityId)

// The same 7 days as the week_day ENUM in the database
export const dayOfWeekSchema = z.enum([
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
])

const scheduleFields = {
  doctorId: entityId,
  dayOfWeek: dayOfWeekSchema,
  startTime: timeSchema, // "HH:MM", like "08:30"
  endTime: timeSchema,
}

// POST /api/doctor-schedules
// "HH:MM" texts compare in the right order ("09:00" > "08:30"), so we can compare them directly
export const createScheduleSchema = z
  .strictObject(scheduleFields)
  .refine((shift) => shift.endTime > shift.startTime, {
    message: 'End time must be after start time.',
    path: ['endTime'],
  })

// PUT /api/doctor-schedules/:id
// The end after start check is in the service: the client may send only one of the two times
export const updateScheduleSchema = z
  .strictObject(scheduleFields)
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, 'Send at least one field to update.')

// GET /api/doctor-schedules?page=1&limit=10&doctorId=1&dayOfWeek=Monday
export const listSchedulesSchema = paginationSchema
  .extend({
    doctorId: queryId.optional(),
    dayOfWeek: dayOfWeekSchema.optional(),
  })
  .strict()

export type DayOfWeek = z.infer<typeof dayOfWeekSchema>
export type CreateScheduleInput = z.infer<typeof createScheduleSchema>
export type ListSchedulesQuery = z.infer<typeof listSchedulesSchema>