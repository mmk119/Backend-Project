// Doctors routes: which URL goes to which controller function, and who is allowed.
// "/" here means /api/doctors (see src/routes.ts).

import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate'
import { authorize } from '../../middleware/authorize'
import { doctorController } from './doctorController'

export const doctorRoutes: Router = Router()

// Every doctor route needs a logged in user (401 without the login cookie)
doctorRoutes.use(authenticate)

// Everyone on staff can read doctors, only the Admin changes them (403 otherwise)
const canRead = authorize('Admin', 'Receptionist', 'Doctor', 'Nurse', 'Pharmacist')
const canManage = authorize('Admin')

doctorRoutes.get('/', canRead, doctorController.list)
doctorRoutes.get('/:id', canRead, doctorController.get)
doctorRoutes.post('/', canManage, doctorController.create)
doctorRoutes.put('/:id', canManage, doctorController.update)
doctorRoutes.delete('/:id', canManage, doctorController.delete)