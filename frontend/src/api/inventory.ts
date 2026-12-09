// Inventory API (read only)
import { apiRequest, type ListQuery, type Page } from './client'

export type ItemCategory = 'Medicine' | 'Equipment' | 'Supply'

export interface InventoryItem {
  itemId: number
  itemName: string
  category: ItemCategory
  quantity: number
  expiryDate: string | null
}

export interface InventoryQuery extends ListQuery {
  category?: ItemCategory
  sort?: 'itemId' | 'itemName' | 'quantity' | 'expiryDate'
}

export const inventoryApi = {
  list: (query?: InventoryQuery) => apiRequest<Page<InventoryItem>>('/inventory', { query }),
  get: (id: number) =>
    apiRequest<{ data: InventoryItem }>(`/inventory/${id}`).then((body) => body.data),
}
