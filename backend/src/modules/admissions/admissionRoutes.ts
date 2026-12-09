import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate'
import { authorize } from '../../middleware/authorize'
import { admissionController } from './admissionController'
import { auditAdmission } from './admissionAudit'

export const admissionRoutes: Router = Router()

// Prevent caching of sensitive admission information.
admissionRoutes.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store')
  next()
})

admissionRoutes.use(authenticate)

const canRead = authorize(
  'Admin', 'Receptionist', 'Nurse', 'Doctor',
)

const canCreate = authorize(
  'Admin', 'Receptionist', 'Doctor',
)

const canUpdate = authorize(
  'Admin', 'Doctor', 'Nurse',
)

const canDischarge = authorize('Admin', 'Doctor')
const canDelete = authorize('Admin')

admissionRoutes.get(
  '/available-beds',
  canRead,
  admissionController.availableBeds,
)

admissionRoutes.get('/', canRead, admissionController.list)
admissionRoutes.get('/:id', canRead, admissionController.get)
admissionRoutes.post('/', auditAdmission('admission.create'), canCreate, admissionController.create)
admissionRoutes.put('/:id', auditAdmission('admission.update'), canUpdate, admissionController.update)

admissionRoutes.post(
  '/:id/discharge',
  auditAdmission('admission.discharge'),
  canDischarge,
  admissionController.discharge,
)

admissionRoutes.delete(
  '/:id',
  auditAdmission('admission.delete'),
  canDelete,
  admissionController.delete,
)