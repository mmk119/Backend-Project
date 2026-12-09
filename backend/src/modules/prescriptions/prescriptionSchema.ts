// Prescriptions schema: the rules for the data a client can send.
// A prescription is one medicine given in one visit (one medical record).

import { z } from 'zod'
import { orderSchema, paginationSchema } from '../../common/schemas'

const entityId = z.number().int().positive().max(2147483647)

// An id sent in the URL arrives as text like "3": only digits, then turned into a number
const queryId = z
  .string()
  .regex(/^\d+$/, 'Must be a positive whole number.')
  .transform(Number)
  .pipe(entityId)

// The medicine and how to take it. The max lengths match the database columns.
// ItemCategory isn't here: it's always 'Medicine' and the database fills it in.
const prescriptionFields = {
  itemId: entityId,
  dosage: z.string().trim().min(1).max(50), // like "500 mg"
  frequency: z.string().trim().min(1).max(50), // like "twice a day"
  durationDays: z.number().int().min(1, 'Duration must be at least one day.').max(365),
  instructions: z.string().trim().max(255).nullable().optional(),
}

// POST /api/prescriptions
export const createPrescriptionSchema = z.strictObject({
  recordId: entityId,
  ...prescriptionFields,
})

// PUT /api/prescriptions/:id
// No recordId: a prescription can't be moved to another visit
export const updatePrescriptionSchema = z
  .strictObject(prescriptionFields)
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, 'Send at least one field to update.')

// GET /api/prescriptions?page=1&limit=10&recordId=1&itemId=4&order=desc
export const listPrescriptionsSchema = paginationSchema
  .extend({
    recordId: queryId.optional(),
    itemId: queryId.optional(),
    doctorId: queryId.optional(),
    order: orderSchema,
  })
  .strict()

export type CreatePrescriptionInput = z.infer<typeof createPrescriptionSchema>
export type ListPrescriptionsQuery = z.infer<typeof listPrescriptionsSchema>