// Doctors controller: reads the request, calls the service, sends the response.
// No try/catch needed: Express 5 sends any error to the error handler by itself.

import type { Request, Response } from 'express'
import { doctorService } from './doctorService'

export const doctorController = {
  async list(req: Request, res: Response): Promise<void> {
    const result = await doctorService.list(req.query)
    res.json(result)
  },

  async get(req: Request, res: Response): Promise<void> {
    const doctor = await doctorService.getById(req.params.id)
    res.json({ data: doctor })
  },

  // 201 = created, and Location tells the client where to find the new doctor
  async create(req: Request, res: Response): Promise<void> {
    const doctor = await doctorService.create(req.body)
    res.location(`/api/doctors/${doctor.doctorId}`).status(201).json({ data: doctor })
  },

  async update(req: Request, res: Response): Promise<void> {
    const doctor = await doctorService.update(req.params.id, req.body)
    res.json({ data: doctor })
  },

  // 204 = done, nothing to send back
  async delete(req: Request, res: Response): Promise<void> {
    await doctorService.delete(req.params.id)
    res.status(204).end()
  },
}