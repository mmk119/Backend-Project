// Prescriptions controller: reads the request, calls the service, sends the response.
// No try/catch needed: Express 5 sends any error to the error handler by itself.

import type { Request, Response } from 'express'
import { HttpError } from '../../errors/HttpError'
import { prescriptionService, type CurrentUser } from './prescriptionService'

// The logged in user. authenticate always puts it in req.user before we get here;
// this check is so TypeScript knows it's there, and a safety net if a route forgets authenticate.
function currentUser(req: Request): CurrentUser {
  if (!req.user) {
    throw new HttpError(401, 'Authentication required.')
  }

  return req.user
}

export const prescriptionController = {
  async list(req: Request, res: Response): Promise<void> {
    const result = await prescriptionService.list(req.query, currentUser(req))
    res.json(result)
  },

  async get(req: Request, res: Response): Promise<void> {
    const prescription = await prescriptionService.getById(req.params.id, currentUser(req))
    res.json({ data: prescription })
  },

  // 201 = created, and Location tells the client where to find the new prescription
  async create(req: Request, res: Response): Promise<void> {
    const prescription = await prescriptionService.create(req.body, currentUser(req))
    res.location(`/api/prescriptions/${prescription.prescriptionId}`).status(201).json({ data: prescription })
  },

  async update(req: Request, res: Response): Promise<void> {
    const prescription = await prescriptionService.update(req.params.id, req.body, currentUser(req))
    res.json({ data: prescription })
  },

  // 204 = done, nothing to send back
  async delete(req: Request, res: Response): Promise<void> {
    await prescriptionService.delete(req.params.id, currentUser(req))
    res.status(204).end()
  },
}