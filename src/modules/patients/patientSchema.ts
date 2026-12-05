// Patients schema: the rules for the data a client can send.
// If something is wrong, parseInput (in the service) sends back a 400 with every bad field.

import { z } from 'zod'
import { dateSchema, listQuerySchema, phoneSchema } from '../../common/schemas'

// Today as text, like "2026-12-05" ('en-CA' is a date format that looks exactly like that)
function today(): string {
  return new Date().toLocaleDateString('en-CA')
}

// The fields of a patient. The max lengths are the same as the columns in the database.
const patientFields = {
  fullName: z.string().trim().min(2).max(100),
  dob: dateSchema.refine((dob) => dob <= today(), 'Date of birth cannot be in the future.'),
  gender: z.enum(['Male', 'Female']),
  contactNumber: phoneSchema,
  // optional fields: the client can leave them out or send null
  address: z.string().max(255).nullable().optional(),
  insuranceProvider: z.string().max(100).nullable().optional(),
  insurancePolicyNumber: z.string().max(50).nullable().optional(),
  emergencyContactName: z.string().max(100).nullable().optional(),
  emergencyContactPhone: phoneSchema.nullable().optional(),
  allergies: z.string().max(255).nullable().optional(),
}

// POST /api/patients   (needs all the required fields, but optional fields can be left out)
// strictObject = any field we don't know is refused (so a typo doesn't get ignored)
export const createPatientSchema = z.strictObject(patientFields)

// PUT /api/patients/:id  (accepts any of them)
// partial = every field becomes optional, but at least one must be sent
export const updatePatientSchema = z
  .strictObject(patientFields)
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, 'Send at least one field to update.')

// GET /api/patients?page=1&limit=10&search=ali&gender=Male&sort=dob&order=desc
// page, limit, search and order come from Rana's listQuerySchema
export const listPatientsSchema = listQuerySchema
  .extend({
    gender: z.enum(['Male', 'Female']).optional(),
    sort: z.enum(['patientId', 'fullName', 'dob']).default('patientId'),
  })
  .strict()

export type CreatePatientInput = z.infer<typeof createPatientSchema>
export type ListPatientsQuery = z.infer<typeof listPatientsSchema>