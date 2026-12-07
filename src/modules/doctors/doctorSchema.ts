// Doctors schema: the rules for the data a client can send.
// If something is wrong, parseInput (in the service) sends back a 400 with every bad field.

import { z } from 'zod'
import { emailSchema, listQuerySchema, phoneSchema } from '../../common/schemas'

// An id sent in the body, as a real number (1 to the biggest INTEGER in PostgreSQL)
const entityId = z.number().int().positive().max(2147483647)

// An id sent in the URL arrives as text like "3": only digits, then turned into a number
const queryId = z
  .string()
  .regex(/^\d+$/, 'Must be a positive whole number.')
  .transform(Number)
  .pipe(entityId)

// The fields of a doctor. The max lengths match the database columns.
const doctorFields = {
  fullName: z.string().trim().min(2).max(100),
  specialization: z.string().trim().min(2).max(100),
  // saved in lowercase, so K.Haddad@... and k.haddad@... are the same email
  email: emailSchema.transform((email) => email.toLowerCase()),
  contactNumber: phoneSchema,
  // a fee like 80 or 80.5 or 80.25, never negative, at most 2 decimals (the column is DECIMAL(10,2))
  consultationFee: z
    .number()
    .min(0, 'Fee cannot be negative.')
    .max(99999999.99)
    .refine((fee) => /^\d+(\.\d{1,2})?$/.test(String(fee)), 'Fee can have at most 2 decimals.'),
  departmentId: entityId,
}

// POST /api/doctors   (a new doctor is always active, so isActive isn't sent)
export const createDoctorSchema = z.strictObject(doctorFields)

// PUT /api/doctors/:id   (any field, plus isActive to deactivate a doctor who left)
export const updateDoctorSchema = z
  .strictObject({ ...doctorFields, isActive: z.boolean() })
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, 'Send at least one field to update.')

// GET /api/doctors?page=1&limit=10&search=karim&departmentId=1&specialization=Cardiologist&isActive=true
export const listDoctorsSchema = listQuerySchema
  .extend({
    departmentId: queryId.optional(),
    specialization: z.string().trim().min(1).max(100).optional(),
    // the URL sends "true" or "false" as text, so we turn it into a real boolean
    isActive: z
      .enum(['true', 'false'])
      .transform((value) => value === 'true')
      .optional(),
    sort: z.enum(['doctorId', 'fullName', 'consultationFee']).default('doctorId'),
  })
  .strict()

export type CreateDoctorInput = z.infer<typeof createDoctorSchema>
export type ListDoctorsQuery = z.infer<typeof listDoctorsSchema>