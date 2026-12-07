// Departments schema: the rules for the data a client can send.
// If something is wrong, parseInput (in the service) sends back a 400 with every bad field.

import { z } from 'zod'
import { listQuerySchema } from '../../common/schemas'

// The fields a department is created with. The max lengths match the database columns.
const departmentFields = {
  departmentName: z.string().trim().min(2).max(100),
  location: z.string().trim().min(2).max(100),
}

// POST /api/departments
// No headDoctorId here: a brand new department has no doctors yet, so it can't have a head.
export const createDepartmentSchema = z.strictObject(departmentFields)

// PUT /api/departments/:id
// headDoctorId can be set here, once a doctor of this department exists (or set back to null).
export const updateDepartmentSchema = z
  .strictObject({
    ...departmentFields,
    headDoctorId: z.number().int().positive().max(2147483647).nullable(),
  })
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, 'Send at least one field to update.')

// GET /api/departments?page=1&limit=10&search=card&sort=departmentName&order=desc
export const listDepartmentsSchema = listQuerySchema
  .extend({
    sort: z.enum(['departmentId', 'departmentName']).default('departmentId'),
  })
  .strict()

export type CreateDepartmentInput = z.infer<typeof createDepartmentSchema>
export type ListDepartmentsQuery = z.infer<typeof listDepartmentsSchema>