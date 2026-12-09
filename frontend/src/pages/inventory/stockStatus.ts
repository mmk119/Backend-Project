// Warnings for the stock and the expiry date
import type { BandTone } from '../../components/Band'

export const LOW_STOCK = 10
export const EXPIRY_WARNING_DAYS = 30

export interface Warning {
  tone: BandTone
  label: string
}

export function stockWarning(quantity: number): Warning | null {
  if (quantity === 0) return { tone: 'red', label: 'Out of stock' }
  if (quantity < LOW_STOCK) return { tone: 'amber', label: 'Low stock' }
  return null
}

// today is "2026-12-09", passed in so the tests don't depend on the real date
export function expiryWarning(expiryDate: string | null, today: string): Warning | null {
  if (!expiryDate) return null
  if (expiryDate < today) return { tone: 'red', label: 'Expired' }

  const days = (Date.parse(expiryDate) - Date.parse(today)) / 86_400_000
  if (days <= EXPIRY_WARNING_DAYS) return { tone: 'amber', label: 'Expires soon' }
  return null
}
