// Prescriptions API
import { crudApi } from './client'

export interface Prescription {
  prescriptionId: number
  recordId: number
  itemId: number
  medicineName: string
  dosage: string
  frequency: string
  durationDays: number
  instructions: string | null
  patientId: number
  patientName: string
  doctorId: number
  doctorName: string
}

export const prescriptionsApi = crudApi<Prescription>('/prescriptions')
