// Inventory service: checks the input, decides the errors, and calls the repository.
// It never uses req or res.

import { parseId, parseInput } from '../../common/schemas'
import { HttpError } from '../../errors/HttpError'
import { buildPagination, type Pagination } from '../../utils/pagination'
import { inventoryRepository, type InventoryItem } from './inventoryRepository'
import { listInventorySchema } from './inventorySchema'

export const inventoryService = {
  async list(query: unknown): Promise<{ data: InventoryItem[]; pagination: Pagination }> {
    const filters = parseInput(listInventorySchema, query)
    const { rows, total } = await inventoryRepository.findAll(filters)

    return { data: rows, pagination: buildPagination(filters.page, filters.limit, total) }
  },

  async getById(value: unknown): Promise<InventoryItem> {
    const id = parseId(value, 'Item id')
    const item = await inventoryRepository.findById(id)

    if (!item) {
      throw new HttpError(404, 'Item not found.')
    }

    return item
  },
}
