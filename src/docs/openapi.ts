// The Swagger (OpenAPI) description of the whole API.
// swagger-ui-express turns this object into the page at http://localhost:3000/api/docs
//
// Each module describes its own routes in its own file (paths + schemas),
// and this file puts all of them together. To add a module: make a xDocs.ts file
// like patientDocs.ts, then add its paths and schemas below.

import { appointmentPaths, appointmentSchemas } from './appointmentDocs'
import { authPaths, authSchemas } from './authDocs'
import { securitySchemes, sharedParameters, sharedResponses, sharedSchemas } from './components'
import { patientPaths, patientSchemas } from './patientDocs'

import { admissionPaths, admissionSchemas } from './admissionDocs'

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
  tags: [
    { name: 'Admissions', description: 'Hospital stays and bed management' },
    { name: 'Auth', description: 'Login, logout, refresh and staff accounts' },
    { name: 'Patients', description: 'Patient files' },
    { name: 'Appointments', description: 'Booking and managing appointments' },
  ],
  // every route needs the login cookie, unless it says security: [] (like login)
  security: [{ cookieAuth: [] }],
  paths: {
    ...authPaths,
    ...patientPaths,
    ...appointmentPaths,
    ...admissionPaths,
  },
  components: {
    securitySchemes,
    schemas: { ...sharedSchemas, ...authSchemas, ...patientSchemas, ...appointmentSchemas, ...admissionSchemas },
    parameters: sharedParameters,
    responses: sharedResponses,
  },
}