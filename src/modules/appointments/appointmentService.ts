// Appointments service: the booking rules. It checks the input, decides the errors,
// and calls the repository. It never uses req or res.
//
// Who checks what:
// - the schema (Zod): the format, the time is in the future, no status on create
// - this service: the doctor exists, is active, and works at that time; finished appointments are locked
// - the database: no double booking (UNIQUE) and the patient exists (foreign key)
// - the routes: who is logged in and which role can call what; this service adds the doctor rules

import { parseId, parseInput } from '../../common/schemas'
import { HttpError } from '../../errors/HttpError'
import { buildPagination, type Pagination } from '../../utils/pagination'
import {
  createAppointmentSchema,
  listAppointmentsSchema,
  updateAppointmentSchema,
  type AppointmentStatus,
} from './appointmentSchema'
import { appointmentRepository, type Appointment } from './appointmentRepository'
import type { UserRole } from '../auth/authRepository'

// The part of the logged in user (req.user) this service needs
export interface CurrentUser {
  role: UserRole
  doctorId: number | null
}

// Completed, Cancelled and NoShow mean the visit is over, so the appointment can't change anymore
export function isFinished(status: AppointmentStatus): boolean {
  return status !== 'Scheduled'
}

// A doctor only works with their own appointments. Other roles can see all of them.
export function isOtherDoctorsAppointment(appointment: { doctorId: number }, user: CurrentUser): boolean {
  return user.role === 'Doctor' && appointment.doctorId !== user.doctorId
}

// A doctor can only change the status (Completed, NoShow...), not the time, the doctor or the reason
export function onlyStatusChanged(changes: object): boolean {
  return Object.keys(changes).every((field) => field === 'status')
}

// The checks the database can't do by itself, used when booking and when rescheduling
async function checkDoctor(doctorId: number, dateTime: string): Promise<void> {
  const doctor = await appointmentRepository.findDoctor(doctorId)

  if (!doctor) {
    throw new HttpError(404, 'Doctor not found.')
  }

  // 409 (not 400): the request is correct, but the data says no
  if (!doctor.isActive) {
    throw new HttpError(409, 'This doctor is not active.')
  }

  const works = await appointmentRepository.doctorWorksAt(doctorId, dateTime)

  if (!works) {
    throw new HttpError(409, "The doctor doesn't work at this time.")
  }
}

export const appointmentService = {
  async list(query: unknown, user: CurrentUser): Promise<{ data: Appointment[]; pagination: Pagination }> {
    const filters = parseInput(listAppointmentsSchema, query)

    // A doctor always gets only their own list, whatever doctorId they send.
    // A doctor account always has a doctorId; 0 is just a safety net that matches nothing.
    if (user.role === 'Doctor') {
      filters.doctorId = user.doctorId ?? 0
    }

    const { rows, total } = await appointmentRepository.findAll(filters)

    return { data: rows, pagination: buildPagination(filters.page, filters.limit, total) }
  },

  async getById(value: unknown, user: CurrentUser): Promise<Appointment> {
    const id = parseId(value, 'Appointment id')
    const appointment = await appointmentRepository.findById(id)

    if (!appointment) {
      throw new HttpError(404, 'Appointment not found.')
    }

    if (isOtherDoctorsAppointment(appointment, user)) {
      throw new HttpError(403, 'You can only see your own appointments.')
    }

    return appointment
  },

  // Double booking and a wrong patientId are refused by the database (UNIQUE and foreign key),
  // and the error handler sends 409 or 404. A check in code could be beaten by two requests
  // at the same moment, the database constraint can't.
  async create(input: unknown): Promise<Appointment> {
    const appointment = parseInput(createAppointmentSchema, input)

    await checkDoctor(appointment.doctorId, appointment.appointmentDateTime)

    return appointmentRepository.create(appointment)
  },

  // PUT only sends what changes. Cancelling is a PUT with { "status": "Cancelled" },
  // not a DELETE, so the appointment stays in the history.
  async update(value: unknown, input: unknown, user: CurrentUser): Promise<Appointment> {
    const id = parseId(value, 'Appointment id')
    const changes = parseInput(updateAppointmentSchema, input)

    const appointment = await appointmentRepository.findById(id)

    if (!appointment) {
      throw new HttpError(404, 'Appointment not found.')
    }

    if (user.role === 'Doctor') {
      if (isOtherDoctorsAppointment(appointment, user)) {
        throw new HttpError(403, 'You can only change your own appointments.')
      }

      if (!onlyStatusChanged(changes)) {
        throw new HttpError(403, 'Doctors can only change the status of an appointment.')
      }
    }

    if (isFinished(appointment.status)) {
      throw new HttpError(409, 'This appointment is already finished.')
    }

    // take all the old values, then replace the ones that changed
    const newValues = { ...appointment, ...changes }

    // a new doctor or a new time = a reschedule, so we check the doctor again
    if (changes.doctorId || changes.appointmentDateTime) {
      await checkDoctor(newValues.doctorId, newValues.appointmentDateTime)
    }

    const updatedAppointment = await appointmentRepository.update(id, newValues)

    if (!updatedAppointment) {
      throw new HttpError(404, 'Appointment not found.')
    }

    return updatedAppointment
  },

  // Only to fix mistakes. An appointment with a medical record can't be deleted
  // (ON DELETE RESTRICT), so the database refuses and the error handler sends 409.
  async delete(value: unknown): Promise<void> {
    const id = parseId(value, 'Appointment id')
    const deleted = await appointmentRepository.delete(id)

    if (!deleted) {
      throw new HttpError(404, 'Appointment not found.')
    }
  },
}