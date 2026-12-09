import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderPage } from '../test/renderPage'
import { Layout } from './Layout'
import { AppRoutes } from './routes'

describe('routes and the sidebar', () => {
  it('sends a logged out user to the login page', async () => {
    renderPage(<AppRoutes />, { role: null, route: '/patients' })

    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeTruthy()
  })

  it('shows each role only its own links', () => {
    renderPage(<Layout />, { role: 'Pharmacist' })

    const nav = screen.getByRole('navigation')
    expect(within(nav).getByRole('link', { name: 'Prescriptions' })).toBeTruthy()
    expect(within(nav).queryByRole('link', { name: 'Patients' })).toBeNull()
    expect(within(nav).queryByRole('link', { name: 'Staff accounts' })).toBeNull()
  })

  it("closes a page to a role that can't open it", () => {
    renderPage(<AppRoutes />, { role: 'Receptionist', route: '/staff' })

    expect(screen.getByRole('heading', { name: "You don't have access to this page" })).toBeTruthy()
  })

  it('logs in and opens the page the user asked for', async () => {
    const { user } = renderPage(<AppRoutes />, { role: null, route: '/departments' })

    await user.type(await screen.findByLabelText('Email'), 'admin@hospital.lb')
    await user.type(screen.getByLabelText('Password'), 'Password123!')
    await user.click(screen.getByRole('button', { name: 'Log in' }))

    expect(await screen.findByRole('heading', { name: 'Departments' })).toBeTruthy()
  })
})
