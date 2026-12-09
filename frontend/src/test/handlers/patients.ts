import { http, HttpResponse } from 'msw'
import type { Patient } from '../../api/patients'
import { pageOf } from '../pageOf'

export const samplePatients: Patient[] = [
  {
    patientId: 1,
    fullName: 'Nour Saad',
    dob: '1988-03-14',
    gender: 'Female',
    address: 'Hamra, Beirut',
    contactNumber: '+961 3 123 456',
    insuranceProvider: 'AXA Middle East',
    insurancePolicyNumber: 'AXA-1001',
    emergencyContactName: 'Ali Saad',
    emergencyContactPhone: '+961 3 654 321',
    allergies: null,
  },
]

export const patientHandlers = [
  http.get('*/api/patients', () => HttpResponse.json(pageOf(samplePatients))),
]
