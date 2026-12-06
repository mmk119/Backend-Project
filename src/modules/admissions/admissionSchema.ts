import { z } from 'zod'
import {
  dateSchema,
  paginationSchema,
  searchSchema,
} from '../../common/schemas'

const entityId = z.number().int().min(1).max(2147483647)

const queryId = z.string()
  .regex(/^\d+$/)
  .transform(Number)
  .pipe(entityId)

const reason = z.string()
  .trim()
  .min(1, 'Admission reason is required.')
  .max(255, 'Admission reason cannot exceed 255 characters.')

export const admissionStatusSchema = z.enum([
  'Active',
  'Discharged',
])

export const createAdmissionSchema = z.object({
  patientId: entityId,
  bedId: entityId,
  doctorId: entityId,
  reason,
}).strict()

export const updateAdmissionSchema = z.object({
  bedId: entityId.optional(),
  doctorId: entityId.optional(),
  reason: reason.optional(),
}).strict().refine(
  (changes) => Object.keys(changes).length > 0,
  'At least one field must be provided.',
)

export const dischargeAdmissionSchema = z.object({}).strict()

export const listAdmissionsSchema = paginationSchema.extend({
  patientId: queryId.optional(),
  doctorId: queryId.optional(),
  bedId: queryId.optional(),
  roomId: queryId.optional(),
  departmentId: queryId.optional(),
  status: admissionStatusSchema.optional(),
  search: searchSchema,
  from: dateSchema.optional(),
  to: dateSchema.optional(),
  sort: z.enum([
    'admissionId',
    'admissionDate',
    'dischargeDate',
  ]).default('admissionDate'),
  order: z.enum(['asc', 'desc']).default('desc'),
}).strict().refine(
  (query) => !query.from || !query.to || query.from <= query.to,
  {
    message: 'From date must not be after to date.',
    path: ['to'],
  },
)

export const listAvailableBedsSchema = paginationSchema.extend({
  roomId: queryId.optional(),
  departmentId: queryId.optional(),
}).strict()

export type AdmissionStatus = z.infer<typeof admissionStatusSchema>
export type CreateAdmissionInput = z.infer<typeof createAdmissionSchema>
export type UpdateAdmissionInput = z.infer<typeof updateAdmissionSchema>
export type ListAdmissionsQuery = z.infer<typeof listAdmissionsSchema>
export type ListAvailableBedsQuery = z.infer<typeof listAvailableBedsSchema>