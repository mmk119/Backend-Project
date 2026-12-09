// Appointments routes: which URL goes to which controller function, and who is allowed.
// "/" here means /api/appointments (see src/routes.ts).

import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate'
import { authorize } from '../../middleware/authorize'
import { appointmentController } from './appointmentController'

export const appointmentRoutes: Router = Router()

// Every appointment route needs a logged in user (401 without the login cookie)
appointmentRoutes.use(authenticate)

// Who can do what (403 for any other role).
// Doctors pass here, but the service then limits them to their own appointments.
const canRead = authorize('Admin', 'Receptionist', 'Nurse', 'Doctor')
const canBook = authorize('Admin', 'Receptionist')
const canUpdate = authorize('Admin', 'Receptionist', 'Doctor')
const canDelete = authorize('Admin')

appointmentRoutes.get('/', canRead, appointmentController.list)
appointmentRoutes.get('/:id', canRead, appointmentController.get)
appointmentRoutes.post('/', canBook, appointmentController.create)
appointmentRoutes.put('/:id', canUpdate, appointmentController.update)
appointmentRoutes.delete('/:id', canDelete, appointmentController.delete)