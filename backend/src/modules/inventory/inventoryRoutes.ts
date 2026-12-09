// Inventory routes: which URL goes to which controller function, and who is allowed.
// "/" here means /api/inventory (see src/routes.ts).
// Read only: the stock is managed outside this API.

import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate'
import { authorize } from '../../middleware/authorize'
import { inventoryController } from './inventoryController'

export const inventoryRoutes: Router = Router()

// Every inventory route needs a logged in user (401 without the login cookie)
inventoryRoutes.use(authenticate)

// The roles that prescribe or give medicines (403 for the Receptionist)
const canRead = authorize('Admin', 'Doctor', 'Nurse', 'Pharmacist')

inventoryRoutes.get('/', canRead, inventoryController.list)
inventoryRoutes.get('/:id', canRead, inventoryController.get)
