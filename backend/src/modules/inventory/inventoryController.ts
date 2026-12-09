// Inventory controller: reads the request, calls the service, sends the response.
// No try/catch needed: Express 5 sends any error to the error handler by itself.

import type { Request, Response } from 'express'
import { inventoryService } from './inventoryService'

export const inventoryController = {
  async list(req: Request, res: Response): Promise<void> {
    const result = await inventoryService.list(req.query)
    res.json(result)
  },

  async get(req: Request, res: Response): Promise<void> {
    const item = await inventoryService.getById(req.params.id)
    res.json({ data: item })
  },
}
