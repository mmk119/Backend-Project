// Auth API
import { apiRequest } from './client'

export type Role = 'Admin' | 'Doctor' | 'Nurse' | 'Receptionist' | 'Pharmacist'

export const ROLES: Role[] = ['Admin', 'Doctor', 'Nurse', 'Receptionist', 'Pharmacist']

export interface User {
  id: number
  email: string
  role: Role
  doctorId: number | null
  nurseId: number | null
  isActive: boolean
  createdAt: string
}

// doctorId for a Doctor, nurseId for a Nurse
export interface RegisterInput {
  email: string
  password: string
  role: Role
  doctorId?: number | null
  nurseId?: number | null
}

export const authApi = {
  login: (email: string, password: string) =>
    apiRequest<{ data: User }>('/auth/login', { method: 'POST', body: { email, password } }).then(
      (body) => body.data,
    ),

  logout: () => apiRequest<void>('/auth/logout', { method: 'POST' }),

  me: () => apiRequest<{ data: User }>('/auth/me').then((body) => body.data),

  register: (input: RegisterInput) =>
    apiRequest<{ data: User }>('/auth/register', { method: 'POST', body: input }).then(
      (body) => body.data,
    ),
}
