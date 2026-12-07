// Departments controller: reads the request, calls the service, sends the response.
// No try/catch needed: Express 5 sends any error to the error handler by itself.

import type { Request, Response } from 'express'
import { departmentService } from './departmentService'

export const departmentController = {
  async list(req: Request, res: Response): Promise<void> {
    const result = await departmentService.list(req.query)
    res.json(result)
  },

  async get(req: Request, res: Response): Promise<void> {
    const department = await departmentService.getById(req.params.id)
    res.json({ data: department })
  },

  // 201 = created, and Location tells the client where to find the new department
  async create(req: Request, res: Response): Promise<void> {
    const department = await departmentService.create(req.body)
    res.location(`/api/departments/${department.departmentId}`).status(201).json({ data: department })
  },

  async update(req: Request, res: Response): Promise<void> {
    const department = await departmentService.update(req.params.id, req.body)
    res.json({ data: department })
  },

  // 204 = done, nothing to send back
  async delete(req: Request, res: Response): Promise<void> {
    await departmentService.delete(req.params.id)
    res.status(204).end()
  },
}