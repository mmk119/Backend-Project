// Medical records schema: the rules for the data a client can send.
// A medical record is what the doctor writes after a visit: one record per appointment.

import { z } from 'zod'
import { dateSchema, listQuerySchema } from '../../common/schemas'

const entityId = z.number().int().positive().max(2147483647)

// An id sent in the URL arrives as text like "3": only digits, then turned into a number
const queryId = z
  .string()
  .regex(/^\d+$/, 'Must be a positive whole number.')
  .transform(Number)
  .pipe(entityId)

// What the doctor writes. Treatment and notes are optional (text or null).
const recordFields = {
  diagnosis: z.string().trim().min(2).max(255),
  treatment: z.string().trim().max(2000).nullable().optional(),
  notes: z.string().trim().max(2000).nullable().optional(),
}

// POST /api/medical-records
// dateRecorded isn't here: the database sets it to now
export const createRecordSchema = z.strictObject({
  appointmentId: entityId,
  ...recordFields,
})

// PUT /api/medical-records/:id
// No appointmentId: a record can't be moved to another appointment
export const updateRecordSchema = z
  .strictObject(recordFields)
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, 'Send at least one field to update.')

// GET /api/medical-records?page=1&limit=10&patientId=3&from=2026-01-01&to=2026-12-31&search=angina
export const listRecordsSchema = listQuerySchema
  .extend({
    patientId: queryId.optional(),
    doctorId: queryId.optional(),
    from: dateSchema.optional(),
    to: dateSchema.optional(),
    sort: z.enum(['dateRecorded', 'recordId']).default('dateRecorded'),
    order: z.enum(['asc', 'desc']).default('desc'), // newest first by default
  })
  .strict()
  .refine((query) => !query.from || !query.to || query.from <= query.to, {
    message: 'from cannot be after to.',
    path: ['to'],
  })

export type CreateRecordInput = z.infer<typeof createRecordSchema>
export type ListRecordsQuery = z.infer<typeof listRecordsSchema>