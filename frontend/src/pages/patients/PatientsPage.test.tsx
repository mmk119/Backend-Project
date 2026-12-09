import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { renderPage } from '../../test/renderPage'
import { server } from '../../test/server'
import { samplePatients } from '../../test/handlers/patients'
import PatientsPage from './PatientsPage'

describe('Patients page', () => {
  it('shows the patients from the API', async () => {
    renderPage(<PatientsPage />, { role: 'Receptionist' })

    expect(await screen.findByText('Nour Saad')).toBeTruthy()
    expect(screen.getByText('AXA Middle East')).toBeTruthy()
    expect(screen.getByText('1 patient')).toBeTruthy()
  })

  it('lets a doctor read a patient but not add or edit', async () => {
    const { user } = renderPage(<PatientsPage />, { role: 'Doctor' })

    await user.click(await screen.findByText('Nour Saad'))

    const panel = screen.getByRole('dialog', { name: 'Nour Saad' })
    expect(within(panel).getByLabelText('Full name').matches(':disabled')).toBe(true)
    expect(screen.queryByRole('button', { name: 'Add patient' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Save changes' })).toBeNull()
  })

  it('adds a patient, with empty optional fields sent as null', async () => {
    let sent: Record<string, unknown> = {}
    server.use(
      http.post('*/api/patients', async ({ request }) => {
        sent = (await request.json()) as Record<string, unknown>
        return HttpResponse.json({ data: { ...samplePatients[0], patientId: 2 } }, { status: 201 })
      }),
    )

    const { user } = renderPage(<PatientsPage />, { role: 'Receptionist' })
    await user.click(await screen.findByRole('button', { name: 'Add patient' }))

    const panel = screen.getByRole('dialog', { name: 'Add patient' })
    await user.type(within(panel).getByLabelText('Full name'), 'Ali Mansour')
    await user.type(within(panel).getByLabelText('Date of birth'), '1990-05-20')
    await user.selectOptions(within(panel).getByLabelText('Gender'), 'Male')
    await user.type(within(panel).getAllByLabelText(/^Phone/)[0], '+961 3 222 333')
    await user.click(within(panel).getByRole('button', { name: 'Add patient' }))

    expect(await screen.findByText('Patient added.')).toBeTruthy()
    expect(sent).toMatchObject({ fullName: 'Ali Mansour', gender: 'Male', address: null, allergies: null })
  })

  it('shows the field errors from the API under their fields', async () => {
    server.use(
      http.post('*/api/patients', () =>
        HttpResponse.json(
          {
            error: 'Validation failed.',
            details: [{ field: 'contactNumber', message: 'Invalid phone number.' }],
          },
          { status: 400 },
        ),
      ),
    )

    const { user } = renderPage(<PatientsPage />, { role: 'Admin' })
    await user.click(await screen.findByRole('button', { name: 'Add patient' }))
    const panel = screen.getByRole('dialog', { name: 'Add patient' })
    await user.click(within(panel).getByRole('button', { name: 'Add patient' }))

    expect(await within(panel).findByText('Invalid phone number.')).toBeTruthy()
  })

  it("shows the API message when a patient can't be deleted", async () => {
    server.use(
      http.delete('*/api/patients/1', () =>
        HttpResponse.json({ error: 'This record is used by other records.' }, { status: 409 }),
      ),
    )

    const { user } = renderPage(<PatientsPage />, { role: 'Admin' })
    await user.click(await screen.findByText('Nour Saad'))
    await user.click(screen.getByRole('button', { name: 'Delete patient' }))
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Delete patient' }))

    expect(await screen.findByText('This record is used by other records.')).toBeTruthy()
  })
})
