// Appointments controller: reads the request, calls the service, sends the response.
// No try/catch needed: Express 5 sends any error to the error handler by itself.

import type { Request, Response } from 'express'
import { appointmentService } from './appointmentService'

export const appointmentController = {
  async list(req: Request, res: Response): Promise<void> {
    const result = await appointmentService.list(req.query)
    res.json(result)
  },

  async get(req: Request, res: Response): Promise<void> {
    const appointment = await appointmentService.getById(req.params.id)
    res.json({ data: appointment })
  },

  // 201 = created, and Location tells the client where to find the new appointment
  async create(req: Request, res: Response): Promise<void> {
    const appointment = await appointmentService.create(req.body)
    res.location(`/api/appointments/${appointment.appointmentId}`).status(201).json({ data: appointment })
  },

  async update(req: Request, res: Response): Promise<void> {
    const appointment = await appointmentService.update(req.params.id, req.body)
    res.json({ data: appointment })
  },

  // 204 = done, nothing to send back
  async delete(req: Request, res: Response): Promise<void> {
    await appointmentService.delete(req.params.id)
    res.status(204).end()
  },
}