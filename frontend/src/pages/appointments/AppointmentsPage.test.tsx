import { fireEvent, screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { todayIso } from '../../components/format'
import { sampleAppointments } from '../../test/handlers/appointments'
import { samplePatients } from '../../test/handlers/patients'
import { pageOf } from '../../test/pageOf'
import { renderPage } from '../../test/renderPage'
import { server } from '../../test/server'
import AppointmentsPage from './AppointmentsPage'

const doctor = { doctorId: 1, fullName: 'Karim Haddad', specialization: 'Cardiologist', isActive: true }
const shift = { scheduleId: 1, doctorId: 1, doctorName: 'Karim Haddad', dayOfWeek: 'Monday', startTime: '12:00', endTime: '15:00' }

// doctors and schedules are Malak's mocks, so this file answers them itself
beforeEach(() => {
  server.use(
    http.get('*/api/doctors', () => HttpResponse.json(pageOf([doctor]))),
    http.get('*/api/doctor-schedules', () => HttpResponse.json(pageOf([shift]))),
  )
})

describe('Appointments page', () => {
  it('starts the list from today', async () => {
    let from: string | null = null
    server.use(
      http.get('*/api/appointments', ({ request }) => {
        from = new URL(request.url).searchParams.get('from')
        return HttpResponse.json(pageOf(sampleAppointments))
      }),
    )

    renderPage(<AppointmentsPage />, { role: 'Receptionist' })

    expect(await screen.findByText('Nour Saad')).toBeTruthy()
    expect(within(screen.getByRole('table')).getByText('Scheduled')).toBeTruthy()
    expect(from).toBe(todayIso())
  })

  it('books an appointment and shows the doctor shifts', async () => {
    let sent: Record<string, unknown> = {}
    server.use(
      http.get('*/api/patients', () => HttpResponse.json(pageOf(samplePatients))),
      http.post('*/api/appointments', async ({ request }) => {
        sent = (await request.json()) as Record<string, unknown>
        return HttpResponse.json({ data: sampleAppointments[0] }, { status: 201 })
      }),
    )

    const { user } = renderPage(<AppointmentsPage />, { role: 'Receptionist' })
    await user.click(await screen.findByRole('button', { name: 'Book appointment' }))
    const panel = screen.getByRole('dialog', { name: 'Book appointment' })

    await user.click(within(panel).getByRole('combobox', { name: 'Patient' }))
    await user.click(await within(panel).findByRole('option', { name: /Nour Saad/ }))
    await user.click(within(panel).getByRole('combobox', { name: 'Doctor' }))
    await user.click(await within(panel).findByRole('option', { name: /Karim Haddad/ }))

    expect(await within(panel).findByText('Monday, 12:00 to 15:00')).toBeTruthy()

    fireEvent.change(within(panel).getByLabelText('Date and time'), { target: { value: '2027-01-04T13:00' } })
    await user.click(within(panel).getByRole('button', { name: 'Book appointment' }))

    expect(await screen.findByText('Appointment booked.')).toBeTruthy()
    expect(sent).toEqual({ patientId: 1, doctorId: 1, appointmentDateTime: '2027-01-04T13:00', reason: null })
  })

  it('shows the API message when the doctor does not work at that time', async () => {
    server.use(
      http.get('*/api/patients', () => HttpResponse.json(pageOf(samplePatients))),
      http.post('*/api/appointments', () =>
        HttpResponse.json({ error: "The doctor doesn't work at this time." }, { status: 409 }),
      ),
    )

    const { user } = renderPage(<AppointmentsPage />, { role: 'Admin' })
    await user.click(await screen.findByRole('button', { name: 'Book appointment' }))
    const panel = screen.getByRole('dialog', { name: 'Book appointment' })

    await user.click(within(panel).getByRole('combobox', { name: 'Patient' }))
    await user.click(await within(panel).findByRole('option', { name: /Nour Saad/ }))
    await user.click(within(panel).getByRole('combobox', { name: 'Doctor' }))
    await user.click(await within(panel).findByRole('option', { name: /Karim Haddad/ }))
    fireEvent.change(within(panel).getByLabelText('Date and time'), { target: { value: '2027-01-04T18:00' } })
    await user.click(within(panel).getByRole('button', { name: 'Book appointment' }))

    expect((await within(panel).findByRole('alert')).textContent).toBe("The doctor doesn't work at this time.")
  })

  it('lets a doctor change only the status', async () => {
    let sent: Record<string, unknown> = {}
    server.use(
      http.put('*/api/appointments/1', async ({ request }) => {
        sent = (await request.json()) as Record<string, unknown>
        return HttpResponse.json({ data: { ...sampleAppointments[0], status: 'Completed' } })
      }),
    )

    const { user } = renderPage(<AppointmentsPage />, { role: 'Doctor' })
    await user.click(await screen.findByText('Nour Saad'))
    const panel = screen.getByRole('dialog', { name: 'Appointment' })

    expect(within(panel).queryByRole('combobox', { name: 'Doctor' })).toBeNull()
    await user.selectOptions(within(panel).getByLabelText('Status'), 'Completed')
    await user.click(within(panel).getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByText('Appointment updated.')).toBeTruthy()
    expect(sent).toEqual({ status: 'Completed' })
  })

  it("doesn't let anyone change a finished appointment", async () => {
    server.use(
      http.get('*/api/appointments', () =>
        HttpResponse.json(pageOf([{ ...sampleAppointments[0], status: 'Completed' }])),
      ),
    )

    const { user } = renderPage(<AppointmentsPage />, { role: 'Receptionist' })
    await user.click(await screen.findByText('Nour Saad'))

    expect(screen.getByText("This appointment is finished, so it can't be changed.")).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Save changes' })).toBeNull()
  })
})
