// Medical records controller: reads the request, calls the service, sends the response.
// No try/catch needed: Express 5 sends any error to the error handler by itself.

import type { Request, Response } from 'express'
import { HttpError } from '../../errors/HttpError'
import { medicalRecordService, type CurrentUser } from './medicalRecordService'

// The logged in user. authenticate always puts it in req.user before we get here;
// this check is so TypeScript knows it's there, and a safety net if a route forgets authenticate.
function currentUser(req: Request): CurrentUser {
  if (!req.user) {
    throw new HttpError(401, 'Authentication required.')
  }

  return req.user
}

export const medicalRecordController = {
  async list(req: Request, res: Response): Promise<void> {
    const result = await medicalRecordService.list(req.query, currentUser(req))
    res.json(result)
  },

  async get(req: Request, res: Response): Promise<void> {
    const record = await medicalRecordService.getById(req.params.id, currentUser(req))
    res.json({ data: record })
  },

  // 201 = created, and Location tells the client where to find the new record
  async create(req: Request, res: Response): Promise<void> {
    const record = await medicalRecordService.create(req.body, currentUser(req))
    res.location(`/api/medical-records/${record.recordId}`).status(201).json({ data: record })
  },

  async update(req: Request, res: Response): Promise<void> {
    const record = await medicalRecordService.update(req.params.id, req.body, currentUser(req))
    res.json({ data: record })
  },

  // 204 = done, nothing to send back
  async delete(req: Request, res: Response): Promise<void> {
    await medicalRecordService.delete(req.params.id)
    res.status(204).end()
  },
}