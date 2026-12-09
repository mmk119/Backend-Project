// Inventory repository: all the SQL for the Inventory table, nothing else.
// Values always go in as $1, $2... never glued into the SQL text.

import { pool } from '../../db/database'
import type { ItemCategory, ListInventoryQuery } from './inventorySchema'

// The columns we send back (the supplier stays inside the hospital)
const columns = `
  ItemID AS "itemId",
  ItemName AS "itemName",
  Category AS "category",
  Quantity AS "quantity",
  ExpiryDate AS "expiryDate"
`

// A filter that isn't used is null, and "$1 IS NULL OR ..." makes it always true
const filters = `
  WHERE ($1::item_category IS NULL OR Category = $1)
    AND ($2::text IS NULL OR ItemName ILIKE '%' || $2 || '%')
`

// The only columns we allow in ORDER BY
const sortColumns = {
  itemId: 'ItemID',
  itemName: 'ItemName',
  quantity: 'Quantity',
  expiryDate: 'ExpiryDate',
}

export interface InventoryItem {
  itemId: number
  itemName: string
  category: ItemCategory
  quantity: number
  expiryDate: string | null
}

export const inventoryRepository = {
  // One page of items, and how many match in total
  async findAll(query: ListInventoryQuery): Promise<{ rows: InventoryItem[]; total: number }> {
    const sortColumn = sortColumns[query.sort]
    const direction = query.order === 'desc' ? 'DESC' : 'ASC'
    const offset = (query.page - 1) * query.limit
    const values = [query.category ?? null, query.search ?? null]

    // NULLS LAST: equipment has no expiry date, so it goes after the dated items
    const result = await pool.query<InventoryItem>(
      `SELECT ${columns} FROM Inventory
       ${filters}
       ORDER BY ${sortColumn} ${direction} NULLS LAST, ItemID
       LIMIT $3 OFFSET $4`,
      [...values, query.limit, offset],
    )

    const count = await pool.query<{ total: number }>(
      `SELECT COUNT(*)::int AS total FROM Inventory ${filters}`,
      values,
    )

    return { rows: result.rows, total: count.rows[0].total }
  },

  async findById(id: number): Promise<InventoryItem | null> {
    const result = await pool.query<InventoryItem>(
      `SELECT ${columns} FROM Inventory WHERE ItemID = $1`,
      [id],
    )
    return result.rows[0] ?? null
  },
}
