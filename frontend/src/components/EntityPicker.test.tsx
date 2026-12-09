import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { doctorsApi } from '../api/doctors'
import { pageOf } from '../test/pageOf'
import { renderPage } from '../test/renderPage'
import { server } from '../test/server'
import { EntityPicker } from './EntityPicker'

function DoctorField() {
  const [doctorId, setDoctorId] = useState<number | null>(null)

  return (
    <>
      <EntityPicker
        label="Doctor"
        load={(search) => doctorsApi.list({ search, limit: 10 }).then((page) => page.data)}
        toOption={(doctor) => ({ value: doctor.doctorId, label: doctor.fullName })}
        value={doctorId}
        onChange={(value) => setDoctorId(value)}
      />
      <p>Picked: {doctorId ?? 'none'}</p>
    </>
  )
}

describe('EntityPicker', () => {
  it('searches the API and picks a result', async () => {
    server.use(
      http.get('*/api/doctors', () =>
        HttpResponse.json(pageOf([{ doctorId: 1, fullName: 'Karim Haddad' }])),
      ),
    )

    const { user } = renderPage(<DoctorField />)

    await user.type(screen.getByRole('combobox', { name: 'Doctor' }), 'kar')
    await user.click(await screen.findByRole('option', { name: 'Karim Haddad' }))

    expect(screen.getByText('Picked: 1')).toBeTruthy()
    expect((screen.getByRole('combobox', { name: 'Doctor' }) as HTMLInputElement).value).toBe('Karim Haddad')
  })
})
