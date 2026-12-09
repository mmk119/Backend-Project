// Appointments schema: the rules for the data a client can send.
// If something is wrong, parseInput (in the service) sends back a 400 with every bad field.

import { z } from 'zod'
import { dateSchema, orderSchema, paginationSchema } from '../../common/schemas'

// The same 4 values as the appointment_status type in the database
const statusSchema = z.enum(['Scheduled', 'Completed', 'Cancelled', 'NoShow'])
export type AppointmentStatus = z.infer<typeof statusSchema>

// Date and time like "2026-12-07T13:00" (no seconds), and it must be after now
const futureDateTime = z.iso
  .datetime({ local: true, precision: -1, error: 'Date and time must look like 2026-12-07T13:00.' })
  .refine((value) => new Date(value) > new Date(), 'Appointment time must be in the future.')

// POST /api/appointments
// No status here: every new appointment starts as Scheduled (the database default).
// strictObject = if the client sends status (or any unknown field), it's refused.
export const createAppointmentSchema = z.strictObject({
  patientId: z.number().int().positive(),
  doctorId: z.number().int().positive(),
  appointmentDateTime: futureDateTime,
  reason: z.string().max(255).nullable().optional(),
})

// PUT /api/appointments/:id
// No patientId here: you can't move an appointment to another patient.
export const updateAppointmentSchema = z
  .strictObject({
    doctorId: z.number().int().positive(),
    appointmentDateTime: futureDateTime,
    status: statusSchema,
    reason: z.string().max(255).nullable(),
  })
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, 'Send at least one field to update.')

// GET /api/appointments?page=1&limit=10&status=Scheduled&doctorId=1&patientId=3&from=2026-12-01&to=2026-12-31
// Values in the URL are always text, so z.coerce.number() turns "3" into 3
export const listAppointmentsSchema = paginationSchema
  .extend({
    status: statusSchema.optional(),
    doctorId: z.coerce.number().int().positive().optional(),
    patientId: z.coerce.number().int().positive().optional(),
    from: dateSchema.optional(),
    to: dateSchema.optional(),
    sort: z.enum(['appointmentDateTime', 'appointmentId']).default('appointmentDateTime'),
    order: orderSchema,
  })
  .strict()
  .refine((query) => !query.from || !query.to || query.from <= query.to, 'from cannot be after to.')

export type CreateAppointmentInput = z.infer<typeof createAppointmentSchema>
export type ListAppointmentsQuery = z.infer<typeof listAppointmentsSchema>