// Patients routes: which URL goes to which controller function.
// "/" here means /api/patients (see src/routes.ts).

import { Router } from 'express'
import { patientController } from './patientController'

export const patientRoutes: Router = Router()

patientRoutes.get('/', patientController.list)
patientRoutes.get('/:id', patientController.get)
patientRoutes.post('/', patientController.create)
patientRoutes.put('/:id', patientController.update)
patientRoutes.delete('/:id', patientController.delete)