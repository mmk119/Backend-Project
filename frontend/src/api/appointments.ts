// Appointments API
import { crudApi, type ListQuery } from './client'

export type AppointmentStatus = 'Scheduled' | 'Completed' | 'Cancelled' | 'NoShow'

export const APPOINTMENT_STATUSES: AppointmentStatus[] = ['Scheduled', 'Completed', 'Cancelled', 'NoShow']

export interface Appointment {
  appointmentId: number
  patientId: number
  patientName: string
  doctorId: number
  doctorName: string
  appointmentDateTime: string // "2026-12-07T13:00"
  status: AppointmentStatus
  reason: string | null
}

// new appointments start as Scheduled
export interface AppointmentInput {
  patientId: number
  doctorId: number
  appointmentDateTime: string // must be in the future
  reason?: string | null
}

// a Doctor can only change the status
export interface AppointmentChanges {
  doctorId?: number
  appointmentDateTime?: string
  status?: AppointmentStatus
  reason?: string | null
}

export interface AppointmentQuery extends Omit<ListQuery, 'search'> {
  status?: AppointmentStatus
  doctorId?: number
  patientId?: number
  from?: string // "2026-12-01"
  to?: string
  sort?: 'appointmentDateTime' | 'appointmentId'
}

export const appointmentsApi = crudApi<
  Appointment,
  AppointmentInput,
  AppointmentChanges,
  AppointmentQuery
>('/appointments')
