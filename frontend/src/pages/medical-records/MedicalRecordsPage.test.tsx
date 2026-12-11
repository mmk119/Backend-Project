import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { sampleAppointments } from '../../test/handlers/appointments'
import { sampleRecords } from '../../test/handlers/medicalRecords'
import { pageOf } from '../../test/pageOf'
import { renderPage } from '../../test/renderPage'
import { server } from '../../test/server'
import MedicalRecordsPage from './MedicalRecordsPage'

const record = sampleRecords[0]
const completed = { ...sampleAppointments[0], appointmentId: 7, status: 'Completed' }
const prescription = {
  prescriptionId: 1,
  recordId: record.recordId,
  itemId: 4,
  medicineName: 'Aspirin 100 mg',
  dosage: '100 mg',
  frequency: 'Once a day',
  durationDays: 30,
  instructions: null,
}

// doctors and prescriptions are Malak's mocks, so this file answers them itself
beforeEach(() => {
  server.use(
    http.get('*/api/doctors', () => HttpResponse.json(pageOf([]))),
    http.get('*/api/prescriptions', () => HttpResponse.json(pageOf([prescription]))),
  )
})

describe('Medical records page', () => {
  it('lets a nurse read a record and its prescriptions, without changing it', async () => {
    const { user } = renderPage(<MedicalRecordsPage />, { role: 'Nurse' })

    await user.click(await screen.findByText(record.diagnosis))
    const panel = screen.getByRole('dialog', { name: 'Medical record' })

    expect(within(panel).getByText(record.patientName)).toBeTruthy()
    expect(await within(panel).findByText(prescription.medicineName)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Write record' })).toBeNull()
    expect(within(panel).queryByRole('button', { name: 'Save changes' })).toBeNull()
  })

  it('lets a doctor write a record for a completed appointment', async () => {
    let sent: Record<string, unknown> = {}
    const alreadyWritten = { ...completed, appointmentId: record.appointmentId + 100, patientName: 'Omar Itani' }
    server.use(
      http.get('*/api/appointments', () => HttpResponse.json(pageOf([completed, alreadyWritten]))),
      http.get('*/api/medical-records', () =>
        HttpResponse.json(pageOf([{ ...record, appointmentId: alreadyWritten.appointmentId }])),
      ),
      http.post('*/api/medical-records', async ({ request }) => {
        sent = (await request.json()) as Record<string, unknown>
        return HttpResponse.json({ data: record }, { status: 201 })
      }),
    )

    const { user } = renderPage(<MedicalRecordsPage />, { role: 'Doctor' })
    await user.click(await screen.findByRole('button', { name: 'Write record' }))
    const panel = screen.getByRole('dialog', { name: 'Write record' })

    await user.click(within(panel).getByRole('combobox', { name: 'Completed appointment' }))
    await user.click(await within(panel).findByRole('option', { name: new RegExp(completed.patientName) }))
    await user.type(within(panel).getByLabelText('Diagnosis'), 'Seasonal flu')
    await user.click(within(panel).getByRole('button', { name: 'Save record' }))

    expect(await screen.findByText('Medical record saved.')).toBeTruthy()
    // the appointment that already has a record is not offered
    expect(screen.queryByRole('option', { name: /Omar Itani/ })).toBeNull()
    expect(sent).toEqual({ appointmentId: 7, diagnosis: 'Seasonal flu', treatment: null, notes: null })
  })

  it('shows the API message when the appointment already has a record', async () => {
    server.use(
      http.get('*/api/appointments', () => HttpResponse.json(pageOf([completed]))),
      http.post('*/api/medical-records', () =>
        HttpResponse.json({ error: 'This appointment already has a medical record.' }, { status: 409 }),
      ),
    )

    const { user } = renderPage(<MedicalRecordsPage />, { role: 'Admin' })
    await user.click(await screen.findByRole('button', { name: 'Write record' }))
    const panel = screen.getByRole('dialog', { name: 'Write record' })

    await user.click(within(panel).getByRole('combobox', { name: 'Completed appointment' }))
    await user.click(await within(panel).findByRole('option', { name: new RegExp(completed.patientName) }))
    await user.type(within(panel).getByLabelText('Diagnosis'), 'Seasonal flu')
    await user.click(within(panel).getByRole('button', { name: 'Save record' }))

    expect((await within(panel).findByRole('alert')).textContent).toBe(
      'This appointment already has a medical record.',
    )
  })

  it('edits the diagnosis of a record', async () => {
    let sent: Record<string, unknown> = {}
    server.use(
      http.put(`*/api/medical-records/${record.recordId}`, async ({ request }) => {
        sent = (await request.json()) as Record<string, unknown>
        return HttpResponse.json({ data: { ...record, ...sent } })
      }),
    )

    const { user } = renderPage(<MedicalRecordsPage />, { role: 'Doctor' })
    await user.click(await screen.findByText(record.diagnosis))
    const panel = screen.getByRole('dialog', { name: 'Edit record' })

    const diagnosis = within(panel).getByLabelText('Diagnosis')
    await user.clear(diagnosis)
    await user.type(diagnosis, 'Unstable angina')
    await user.click(within(panel).getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByText('Medical record updated.')).toBeTruthy()
    expect(sent.diagnosis).toBe('Unstable angina')
  })
})
