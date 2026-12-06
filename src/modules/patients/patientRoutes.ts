// Patients routes: which URL goes to which controller function, and who is allowed.
// "/" here means /api/patients (see src/routes.ts).

import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate'
import { authorize } from '../../middleware/authorize'
import { patientController } from './patientController'

export const patientRoutes: Router = Router()

// Every patient route needs a logged in user (401 without the login cookie)
patientRoutes.use(authenticate)

// Who can do what (403 for any other role)
const canRead = authorize('Admin', 'Receptionist', 'Doctor', 'Nurse')
const canWrite = authorize('Admin', 'Receptionist')
const canDelete = authorize('Admin')

patientRoutes.get('/', canRead, patientController.list)
patientRoutes.get('/:id', canRead, patientController.get)
patientRoutes.post('/', canWrite, patientController.create)
patientRoutes.put('/:id', canWrite, patientController.update)
patientRoutes.delete('/:id', canDelete, patientController.delete)