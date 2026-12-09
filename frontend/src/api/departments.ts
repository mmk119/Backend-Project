// Departments API
import { crudApi } from './client'

export interface Department {
  departmentId: number
  departmentName: string
  location: string
  headDoctorId: number | null
  headDoctorName: string | null
}

export const departmentsApi = crudApi<Department>('/departments')
