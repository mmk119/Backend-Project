import { http, HttpResponse } from 'msw'
import type { MedicalRecord } from '../../api/medicalRecords'
import { pageOf } from '../pageOf'

export const sampleRecords: MedicalRecord[] = [
  {
    recordId: 1,
    appointmentId: 2,
    patientId: 1,
    patientName: 'Nour Saad',
    doctorId: 1,
    doctorName: 'Karim Haddad',
    appointmentDateTime: '2026-12-01T09:00',
    diagnosis: 'Stable angina',
    treatment: 'Rest and medication',
    notes: null,
    dateRecorded: '2026-12-01T09:40',
  },
]

export const medicalRecordHandlers = [
  http.get('*/api/medical-records', () => HttpResponse.json(pageOf(sampleRecords))),
]
