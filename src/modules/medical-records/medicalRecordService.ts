// Medical records service: the rules. It checks the input, decides the errors,
// and calls the repository. It never uses req or res.
//
// The main rule: a doctor only works with records of their own appointments.
// Admins and nurses can see all of them (the routes decide who gets this far).

import { parseId, parseInput } from '../../common/schemas'
import { HttpError } from '../../errors/HttpError'
import { buildPagination, type Pagination } from '../../utils/pagination'
import type { UserRole } from '../auth/authRepository'
import { createRecordSchema, listRecordsSchema, updateRecordSchema } from './medicalRecordSchema'
import { medicalRecordRepository, type MedicalRecord } from './medicalRecordRepository'

// The part of the logged in user (req.user) this service needs
export interface CurrentUser {
  role: UserRole
  doctorId: number | null
}

// true when a doctor looks at someone else's record. Other roles are never blocked here.
export function isOtherDoctorsRecord(record: { doctorId: number }, user: CurrentUser): boolean {
  return user.role === 'Doctor' && record.doctorId !== user.doctorId
}

export const medicalRecordService = {
  async list(query: unknown, user: CurrentUser): Promise<{ data: MedicalRecord[]; pagination: Pagination }> {
    const filters = parseInput(listRecordsSchema, query)

    // A doctor always gets only their own records, whatever doctorId they send.
    // 0 is a safety net that matches nothing, in case the account has no doctorId.
    if (user.role === 'Doctor') {
      filters.doctorId = user.doctorId ?? 0
    }

    const { rows, total } = await medicalRecordRepository.findAll(filters)

    return { data: rows, pagination: buildPagination(filters.page, filters.limit, total) }
  },

  async getById(value: unknown, user: CurrentUser): Promise<MedicalRecord> {
    const id = parseId(value, 'Medical record id')
    const record = await medicalRecordRepository.findById(id)

    if (!record) {
      throw new HttpError(404, 'Medical record not found.')
    }

    if (isOtherDoctorsRecord(record, user)) {
      throw new HttpError(403, 'You can only see your own medical records.')
    }

    return record
  },

  // The record doesn't exist yet, so we check the appointment it will belong to
  async create(input: unknown, user: CurrentUser): Promise<MedicalRecord> {
    const record = parseInput(createRecordSchema, input)

    const appointment = await medicalRecordRepository.findAppointment(record.appointmentId)

    if (!appointment) {
      throw new HttpError(404, 'Appointment not found.')
    }

    if (isOtherDoctorsRecord(appointment, user)) {
      throw new HttpError(403, 'You can only write records for your own appointments.')
    }

    // Team decision: a record is written after the visit, so the appointment must be Completed
    if (appointment.status !== 'Completed') {
      throw new HttpError(409, 'A record can only be written for a completed appointment.')
    }

    return medicalRecordRepository.create(record)
  },

  async update(value: unknown, input: unknown, user: CurrentUser): Promise<MedicalRecord> {
    const id = parseId(value, 'Medical record id')
    const changes = parseInput(updateRecordSchema, input)

    const record = await medicalRecordRepository.findById(id)

    if (!record) {
      throw new HttpError(404, 'Medical record not found.')
    }

    if (isOtherDoctorsRecord(record, user)) {
      throw new HttpError(403, 'You can only change your own medical records.')
    }

    const updatedRecord = await medicalRecordRepository.update(id, { ...record, ...changes })

    if (!updatedRecord) {
      throw new HttpError(404, 'Medical record not found.')
    }

    return updatedRecord
  },

  // Admin only (see the routes), to fix mistakes. Its prescriptions are deleted with it.
  async delete(value: unknown): Promise<void> {
    const id = parseId(value, 'Medical record id')
    const deleted = await medicalRecordRepository.delete(id)

    if (!deleted) {
      throw new HttpError(404, 'Medical record not found.')
    }
  },
}