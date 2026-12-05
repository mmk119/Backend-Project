// Appointments routes: which URL goes to which controller function.
// "/" here means /api/appointments (see src/routes.ts).

import { Router } from 'express'
import { appointmentController } from './appointmentController'

export const appointmentRoutes: Router = Router()

appointmentRoutes.get('/', appointmentController.list)
appointmentRoutes.get('/:id', appointmentController.get)
appointmentRoutes.post('/', appointmentController.create)
appointmentRoutes.put('/:id', appointmentController.update)
appointmentRoutes.delete('/:id', appointmentController.delete)