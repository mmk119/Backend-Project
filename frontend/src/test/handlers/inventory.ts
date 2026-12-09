import { http, HttpResponse } from 'msw'
import type { InventoryItem } from '../../api/inventory'
import { pageOf } from '../pageOf'

export const sampleInventory: InventoryItem[] = [
  { itemId: 1, itemName: 'Aspirin 81 mg', category: 'Medicine', quantity: 500, expiryDate: '2027-06-30' },
  { itemId: 2, itemName: 'Wheelchair', category: 'Equipment', quantity: 12, expiryDate: null },
]

export const inventoryHandlers = [
  http.get('*/api/inventory', () => HttpResponse.json(pageOf(sampleInventory))),
]
