// The Swagger (OpenAPI) description of the whole API.
// swagger-ui-express turns this object into the page at http://localhost:3000/api/docs
//
// Each module describes its own routes in its own file (paths + schemas),
// and this file puts all of them together. To add a module: make a xDocs.ts file
// like patientDocs.ts, then add its paths and schemas below.

import { admissionPaths, admissionSchemas } from './admissionDocs'
import { appointmentPaths, appointmentSchemas } from './appointmentDocs'
import { authPaths, authSchemas } from './authDocs'
import { securitySchemes, sharedParameters, sharedResponses, sharedSchemas } from './components'
import { departmentPaths, departmentSchemas } from './departmentDocs'
import { doctorPaths, doctorSchemas } from './doctorDocs'
import { inventoryPaths, inventorySchemas } from './inventoryDocs'
import { medicalRecordPaths, medicalRecordSchemas } from './medicalRecordDocs'
import { patientPaths, patientSchemas } from './patientDocs'
import { prescriptionPaths, prescriptionSchemas } from './prescriptionDocs'
import { schedulePaths, scheduleSchemas } from './scheduleDocs'

export const openApiDocument = {
  openapi: '3.0.3',
  info: {
    title: 'Hospital Management API',
    version: '1.0.0',
    description:
      'Express, TypeScript and PostgreSQL. To try the protected routes: open Auth, run POST /auth/login ' +
      'with admin@hospital.lb and Password123!, and the browser keeps the login cookie for the next requests.',
  },
  // relative, so "Try it out" calls the same server that shows this page
  servers: [{ url: '/api' }],
  // the order of the groups on the page
  tags: [
    { name: 'Auth', description: 'Login, logout, refresh and staff accounts' },
    { name: 'Patients', description: 'Patient files' },
    { name: 'Departments', description: 'Hospital departments and their head doctors' },
    { name: 'Doctors', description: 'Doctors, their departments and fees' },
    { name: 'Doctor Schedules', description: 'The weekly shifts of each doctor' },
    { name: 'Appointments', description: 'Booking and managing appointments' },
    { name: 'Medical Records', description: 'What the doctor writes after a visit' },
    { name: 'Prescriptions', description: 'The medicines given in a visit' },
    { name: 'Inventory', description: 'Medicines, equipment and supplies (read only)' },
    { name: 'Admissions', description: 'Hospital stays and bed management' },
  ],
  // every route needs the login cookie, unless it says security: [] (like login)
  security: [{ cookieAuth: [] }],
  paths: {
    ...authPaths,
    ...patientPaths,
    ...departmentPaths,
    ...doctorPaths,
    ...schedulePaths,
    ...appointmentPaths,
    ...medicalRecordPaths,
    ...prescriptionPaths,
    ...inventoryPaths,
    ...admissionPaths,
  },
  components: {
    securitySchemes,
    schemas: {
      ...sharedSchemas,
      ...authSchemas,
      ...patientSchemas,
      ...departmentSchemas,
      ...doctorSchemas,
      ...scheduleSchemas,
      ...appointmentSchemas,
      ...medicalRecordSchemas,
      ...prescriptionSchemas,
      ...inventorySchemas,
      ...admissionSchemas,
    },
    parameters: sharedParameters,
    responses: sharedResponses,
  },
}