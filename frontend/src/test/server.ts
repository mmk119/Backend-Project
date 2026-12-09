// Fake API server for the tests
import { setupServer } from 'msw/node'
import { admissionHandlers } from './handlers/admissions'
import { appointmentHandlers } from './handlers/appointments'
import { authHandlers } from './handlers/auth'
import { departmentHandlers } from './handlers/departments'
import { doctorHandlers } from './handlers/doctors'
import { inventoryHandlers } from './handlers/inventory'
import { medicalRecordHandlers } from './handlers/medicalRecords'
import { patientHandlers } from './handlers/patients'
import { prescriptionHandlers } from './handlers/prescriptions'
import { scheduleHandlers } from './handlers/schedules'

export const server = setupServer(
  ...authHandlers,
  ...patientHandlers,
  ...appointmentHandlers,
  ...admissionHandlers,
  ...departmentHandlers,
  ...doctorHandlers,
  ...scheduleHandlers,
  ...medicalRecordHandlers,
  ...prescriptionHandlers,
  ...inventoryHandlers,
)
