// Inventory schema: the rules for the list query.
// The inventory is read only here, so there is no create or update schema.

import { z } from 'zod'
import { listQuerySchema } from '../../common/schemas'

// The same 3 values as the item_category type in the database
const categorySchema = z.enum(['Medicine', 'Equipment', 'Supply'])
export type ItemCategory = z.infer<typeof categorySchema>

// GET /api/inventory?page=1&limit=10&category=Medicine&search=para&sort=itemName&order=asc
export const listInventorySchema = listQuerySchema
  .extend({
    category: categorySchema.optional(),
    sort: z.enum(['itemId', 'itemName', 'quantity', 'expiryDate']).default('itemId'),
  })
  .strict()

export type ListInventoryQuery = z.infer<typeof listInventorySchema>
