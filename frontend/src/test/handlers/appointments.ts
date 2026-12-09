import { http, HttpResponse } from 'msw'
import type { Appointment } from '../../api/appointments'
import { pageOf } from '../pageOf'

export const sampleAppointments: Appointment[] = [
  {
    appointmentId: 1,
    patientId: 1,
    patientName: 'Nour Saad',
    doctorId: 1,
    doctorName: 'Karim Haddad',
    appointmentDateTime: '2026-12-15T10:00',
    status: 'Scheduled',
    reason: 'Chest pain follow up',
  },
]

export const appointmentHandlers = [
  http.get('*/api/appointments', () => HttpResponse.json(pageOf(sampleAppointments))),
]
