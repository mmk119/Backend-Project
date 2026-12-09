// Admissions API
import { crudApi } from './client'

export type AdmissionStatus = 'Active' | 'Discharged'

export interface Admission {
  admissionId: number
  patientId: number
  patientName: string
  doctorId: number
  doctorName: string
  bedId: number
  bedNumber: string
  roomId: number
  roomNumber: string
  departmentId: number
  admissionDate: string
  dischargeDate: string | null
  reason: string
  status: AdmissionStatus
}

export const admissionsApi = crudApi<Admission>('/admissions')
