// Medical records API
import { crudApi, type ListQuery } from './client'

export interface MedicalRecord {
  recordId: number
  appointmentId: number
  patientId: number
  patientName: string
  doctorId: number
  doctorName: string
  appointmentDateTime: string // "2026-12-07T13:00"
  diagnosis: string
  treatment: string | null
  notes: string | null
  dateRecorded: string // set by the database
}

// the appointment must be Completed
export interface MedicalRecordInput {
  appointmentId: number
  diagnosis: string
  treatment?: string | null
  notes?: string | null
}

export interface MedicalRecordChanges {
  diagnosis?: string
  treatment?: string | null
  notes?: string | null
}

// search is on the diagnosis, newest first by default
export interface MedicalRecordQuery extends ListQuery {
  patientId?: number
  doctorId?: number
  from?: string
  to?: string
  sort?: 'dateRecorded' | 'recordId'
}

export const medicalRecordsApi = crudApi<
  MedicalRecord,
  MedicalRecordInput,
  MedicalRecordChanges,
  MedicalRecordQuery
>('/medical-records')
