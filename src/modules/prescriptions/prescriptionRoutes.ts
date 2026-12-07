// Prescriptions routes: which URL goes to which controller function, and who is allowed.
// "/" here means /api/prescriptions (see src/routes.ts).

import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate'
import { authorize } from '../../middleware/authorize'
import { prescriptionController } from './prescriptionController'

export const prescriptionRoutes: Router = Router()

// Every prescription route needs a logged in user (401 without the login cookie)
prescriptionRoutes.use(authenticate)

// Pharmacists read prescriptions to hand out medicines; receptionists don't get them (403).
// Doctors pass here, but the service then limits them to their own prescriptions.
const canRead = authorize('Admin', 'Nurse', 'Pharmacist', 'Doctor')
const canWrite = authorize('Admin', 'Doctor')

prescriptionRoutes.get('/', canRead, prescriptionController.list)
prescriptionRoutes.get('/:id', canRead, prescriptionController.get)
prescriptionRoutes.post('/', canWrite, prescriptionController.create)
prescriptionRoutes.put('/:id', canWrite, prescriptionController.update)
prescriptionRoutes.delete('/:id', canWrite, prescriptionController.delete)