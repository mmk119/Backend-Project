// Patients API
import { crudApi, type ListQuery } from './client'

export type Gender = 'Male' | 'Female'

export interface Patient {
  patientId: number
  fullName: string
  dob: string // "1990-04-12"
  gender: Gender
  address: string | null
  contactNumber: string
  insuranceProvider: string | null
  insurancePolicyNumber: string | null
  emergencyContactName: string | null
  emergencyContactPhone: string | null
  allergies: string | null
}

// optional fields can be null
export type PatientInput = Omit<Patient, 'patientId'>

export type PatientChanges = Partial<PatientInput>

export interface PatientQuery extends ListQuery {
  gender?: Gender
  sort?: 'patientId' | 'fullName' | 'dob'
}

export const patientsApi = crudApi<Patient, PatientInput, PatientChanges, PatientQuery>('/patients')
