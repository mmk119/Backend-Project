// Prescriptions service: the rules. It checks the input, decides the errors,
// and calls the repository. It never uses req or res.
//
// Guarded by the database (the error handler turns them into clear answers):
// - only medicines can be prescribed, not equipment (composite foreign key, 409)
// - the same medicine only once per visit (UNIQUE, 409)
// Checked here: a doctor only prescribes, sees and changes their own prescriptions.

import { parseId, parseInput } from '../../common/schemas'
import { HttpError } from '../../errors/HttpError'
import { buildPagination, type Pagination } from '../../utils/pagination'
import type { UserRole } from '../auth/authRepository'
import {
  createPrescriptionSchema,
  listPrescriptionsSchema,
  updatePrescriptionSchema,
} from './prescriptionSchema'
import { prescriptionRepository, type Prescription } from './prescriptionRepository'

// The part of the logged in user (req.user) this service needs
export interface CurrentUser {
  role: UserRole
  doctorId: number | null
}

// true when a doctor touches someone else's prescription. Other roles are never blocked here.
export function isOtherDoctorsPrescription(item: { doctorId: number }, user: CurrentUser): boolean {
  return user.role === 'Doctor' && item.doctorId !== user.doctorId
}

// Load a prescription and check the user may touch it (404, then 403)
async function findOwnPrescription(id: number, user: CurrentUser): Promise<Prescription> {
  const prescription = await prescriptionRepository.findById(id)

  if (!prescription) {
    throw new HttpError(404, 'Prescription not found.')
  }

  if (isOtherDoctorsPrescription(prescription, user)) {
    throw new HttpError(403, 'You can only access your own prescriptions.')
  }

  return prescription
}

export const prescriptionService = {
  async list(query: unknown, user: CurrentUser): Promise<{ data: Prescription[]; pagination: Pagination }> {
    const filters = parseInput(listPrescriptionsSchema, query)

    // A doctor always gets only their own prescriptions, whatever doctorId they send
    if (user.role === 'Doctor') {
      filters.doctorId = user.doctorId ?? 0
    }

    const { rows, total } = await prescriptionRepository.findAll(filters)

    return { data: rows, pagination: buildPagination(filters.page, filters.limit, total) }
  },

  async getById(value: unknown, user: CurrentUser): Promise<Prescription> {
    const id = parseId(value, 'Prescription id')
    return findOwnPrescription(id, user)
  },

  // The prescription doesn't exist yet, so we check the record it will belong to
  async create(input: unknown, user: CurrentUser): Promise<Prescription> {
    const prescription = parseInput(createPrescriptionSchema, input)

    const record = await prescriptionRepository.findRecordDoctor(prescription.recordId)

    if (!record) {
      throw new HttpError(404, 'Medical record not found.')
    }

    if (isOtherDoctorsPrescription(record, user)) {
      throw new HttpError(403, 'You can only prescribe in your own medical records.')
    }

    return prescriptionRepository.create(prescription)
  },

  async update(value: unknown, input: unknown, user: CurrentUser): Promise<Prescription> {
    const id = parseId(value, 'Prescription id')
    const changes = parseInput(updatePrescriptionSchema, input)

    const prescription = await findOwnPrescription(id, user)

    const updatedPrescription = await prescriptionRepository.update(id, { ...prescription, ...changes })

    if (!updatedPrescription) {
      throw new HttpError(404, 'Prescription not found.')
    }

    return updatedPrescription
  },

  // A doctor can remove a wrong medicine from their own visit, the Admin from any visit
  async delete(value: unknown, user: CurrentUser): Promise<void> {
    const id = parseId(value, 'Prescription id')

    await findOwnPrescription(id, user)

    const deleted = await prescriptionRepository.delete(id)

    if (!deleted) {
      throw new HttpError(404, 'Prescription not found.')
    }
  },
}