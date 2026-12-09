import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { pageOf } from '../../test/pageOf'
import { renderPage } from '../../test/renderPage'
import { server } from '../../test/server'
import InventoryPage from './InventoryPage'
import { expiryWarning, stockWarning } from './stockStatus'

describe('stock warnings', () => {
  it('marks out of stock and low stock', () => {
    expect(stockWarning(0)?.label).toBe('Out of stock')
    expect(stockWarning(5)?.label).toBe('Low stock')
    expect(stockWarning(10)).toBeNull()
  })

  it('marks expired items and items that expire within 30 days', () => {
    expect(expiryWarning('2026-12-01', '2026-12-09')?.label).toBe('Expired')
    expect(expiryWarning('2026-12-29', '2026-12-09')?.label).toBe('Expires soon')
    expect(expiryWarning('2027-06-30', '2026-12-09')).toBeNull()
    expect(expiryWarning(null, '2026-12-09')).toBeNull()
  })
})

describe('Inventory page', () => {
  it('shows the items with their warnings', async () => {
    server.use(
      http.get('*/api/inventory', () =>
        HttpResponse.json(
          pageOf([
            { itemId: 1, itemName: 'Cetirizine 10 mg', category: 'Medicine', quantity: 0, expiryDate: '2099-01-01' },
            { itemId: 2, itemName: 'Wheelchair', category: 'Equipment', quantity: 12, expiryDate: null },
          ]),
        ),
      ),
    )

    renderPage(<InventoryPage />, { role: 'Pharmacist' })

    const table = await screen.findByRole('table')
    expect(await within(table).findByText('Cetirizine 10 mg')).toBeTruthy()
    expect(within(table).getByText('Out of stock')).toBeTruthy()
    expect(within(table).getByText('No expiry')).toBeTruthy()
    expect(screen.getByText('2 items')).toBeTruthy()
  })

  it('sends the category and the sort to the API', async () => {
    const urls: string[] = []
    server.use(
      http.get('*/api/inventory', ({ request }) => {
        urls.push(new URL(request.url).search)
        return HttpResponse.json(pageOf([]))
      }),
    )

    const { user } = renderPage(<InventoryPage />, { role: 'Doctor' })
    await user.selectOptions(await screen.findByLabelText('Category'), 'Medicine')
    await user.selectOptions(screen.getByLabelText('Sort by'), 'expiryDate')

    expect(await screen.findByText('No items match these filters.')).toBeTruthy()
    expect(urls.at(-1)).toBe('?category=Medicine&sort=expiryDate')
  })
})
