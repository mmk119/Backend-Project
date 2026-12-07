// Doctor schedules routes: which URL goes to which controller function, and who is allowed.
// "/" here means /api/doctor-schedules (see src/routes.ts).

import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate'
import { authorize } from '../../middleware/authorize'
import { scheduleController } from './scheduleController'

export const scheduleRoutes: Router = Router()

// Every schedule route needs a logged in user (401 without the login cookie)
scheduleRoutes.use(authenticate)

// Everyone on staff can read schedules (the reception needs them to book),
// only the Admin changes them (403 otherwise)
const canRead = authorize('Admin', 'Receptionist', 'Doctor', 'Nurse', 'Pharmacist')
const canManage = authorize('Admin')

scheduleRoutes.get('/', canRead, scheduleController.list)
scheduleRoutes.get('/:id', canRead, scheduleController.get)
scheduleRoutes.post('/', canManage, scheduleController.create)
scheduleRoutes.put('/:id', canManage, scheduleController.update)
scheduleRoutes.delete('/:id', canManage, scheduleController.delete)