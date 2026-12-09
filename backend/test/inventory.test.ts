// Inventory: tests for the list query rules. No database needed.

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { listInventorySchema } from '../src/modules/inventory/inventorySchema'

test('the inventory list sorts by id by default', () => {
  const result = listInventorySchema.safeParse({})
  assert.equal(result.success && result.data.sort, 'itemId')
})

test('the inventory list filters by one of the 3 categories', () => {
  assert.equal(listInventorySchema.safeParse({ category: 'Medicine' }).success, true)
  assert.equal(listInventorySchema.safeParse({ category: 'Food' }).success, false)
})

test('the inventory list can sort by expiry date or quantity', () => {
  assert.equal(listInventorySchema.safeParse({ sort: 'expiryDate', order: 'asc' }).success, true)
  assert.equal(listInventorySchema.safeParse({ sort: 'quantity', order: 'desc' }).success, true)
  assert.equal(listInventorySchema.safeParse({ sort: 'supplierId' }).success, false)
})

test('the inventory list refuses unknown filters', () => {
  assert.equal(listInventorySchema.safeParse({ supplierId: '1' }).success, false)
})

test('the inventory search is trimmed', () => {
  const result = listInventorySchema.safeParse({ search: '  para  ' })
  assert.equal(result.success && result.data.search, 'para')
})
