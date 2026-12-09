// Departments routes: which URL goes to which controller function, and who is allowed.
// "/" here means /api/departments (see src/routes.ts).

import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate'
import { authorize } from '../../middleware/authorize'
import { departmentController } from './departmentController'

export const departmentRoutes: Router = Router()

// Every department route needs a logged in user (401 without the login cookie)
departmentRoutes.use(authenticate)

// Everyone on staff can read departments, only the Admin changes them (403 otherwise)
const canRead = authorize('Admin', 'Receptionist', 'Doctor', 'Nurse', 'Pharmacist')
const canManage = authorize('Admin')

departmentRoutes.get('/', canRead, departmentController.list)
departmentRoutes.get('/:id', canRead, departmentController.get)
departmentRoutes.post('/', canManage, departmentController.create)
departmentRoutes.put('/:id', canManage, departmentController.update)
departmentRoutes.delete('/:id', canManage, departmentController.delete)