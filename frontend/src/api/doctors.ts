// Doctors API
import { crudApi } from './client'

export interface Doctor {
  doctorId: number
  fullName: string
  specialization: string
  email: string
  contactNumber: string
  consultationFee: number
  departmentId: number
  departmentName: string
  isActive: boolean
}

export const doctorsApi = crudApi<Doctor>('/doctors')
