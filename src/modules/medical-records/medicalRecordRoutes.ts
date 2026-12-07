// Medical records routes: which URL goes to which controller function, and who is allowed.
// "/" here means /api/medical-records (see src/routes.ts).

import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate'
import { authorize } from '../../middleware/authorize'
import { medicalRecordController } from './medicalRecordController'

export const medicalRecordRoutes: Router = Router()

// Every record route needs a logged in user (401 without the login cookie)
medicalRecordRoutes.use(authenticate)

// Medical data: receptionists and pharmacists don't get it (403).
// Doctors pass here, but the service then limits them to their own records.
const canRead = authorize('Admin', 'Nurse', 'Doctor')
const canWrite = authorize('Admin', 'Doctor')
const canDelete = authorize('Admin')

medicalRecordRoutes.get('/', canRead, medicalRecordController.list)
medicalRecordRoutes.get('/:id', canRead, medicalRecordController.get)
medicalRecordRoutes.post('/', canWrite, medicalRecordController.create)
medicalRecordRoutes.put('/:id', canWrite, medicalRecordController.update)
medicalRecordRoutes.delete('/:id', canDelete, medicalRecordController.delete)