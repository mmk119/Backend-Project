// Patients controller: reads the request, calls the service, sends the response.

import type { Request, Response } from 'express'
import { patientService } from './patientService'

export const patientController = {
  async list(req: Request, res: Response): Promise<void> {
    const result = await patientService.list(req.query)
    res.json(result)
  },

  async get(req: Request, res: Response): Promise<void> {
    const patient = await patientService.getById(req.params.id)
    res.json({ data: patient })
  },

  // 201 = created, and Location tells the client where to find the new patient
  async create(req: Request, res: Response): Promise<void> {
    const patient = await patientService.create(req.body)
    res.location(`/api/patients/${patient.patientId}`).status(201).json({ data: patient })
  },

  async update(req: Request, res: Response): Promise<void> {
    const patient = await patientService.update(req.params.id, req.body)
    res.json({ data: patient })
  },

  // 204 = done, nothing to send back
  async delete(req: Request, res: Response): Promise<void> {
    await patientService.delete(req.params.id)
    res.status(204).end()
  },
}