// Appointments controller: reads the request, calls the service, sends the response.
// No try/catch needed: Express 5 sends any error to the error handler by itself.

import type { Request, Response } from 'express'
import { HttpError } from '../../errors/HttpError'
import { appointmentService, type CurrentUser } from './appointmentService'

// The logged in user. authenticate always puts it in req.user before we get here;
// this check is so TypeScript knows it's there, and a safety net if a route forgets authenticate.
function currentUser(req: Request): CurrentUser {
  if (!req.user) {
    throw new HttpError(401, 'Authentication required.')
  }

  return req.user
}

export const appointmentController = {
  async list(req: Request, res: Response): Promise<void> {
    const result = await appointmentService.list(req.query, currentUser(req))
    res.json(result)
  },

  async get(req: Request, res: Response): Promise<void> {
    const appointment = await appointmentService.getById(req.params.id, currentUser(req))
    res.json({ data: appointment })
  },

  // 201 = created, and Location tells the client where to find the new appointment
  async create(req: Request, res: Response): Promise<void> {
    const appointment = await appointmentService.create(req.body)
    res.location(`/api/appointments/${appointment.appointmentId}`).status(201).json({ data: appointment })
  },

  async update(req: Request, res: Response): Promise<void> {
    const appointment = await appointmentService.update(req.params.id, req.body, currentUser(req))
    res.json({ data: appointment })
  },

  // 204 = done, nothing to send back
  async delete(req: Request, res: Response): Promise<void> {
    await appointmentService.delete(req.params.id)
    res.status(204).end()
  },
}