import { screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { renderPage } from '../test/renderPage'
import { FormField } from './FormField'
import { SidePanel } from './SidePanel'

function Form() {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')

  return (
    <SidePanel open title="Add patient" onClose={() => setName('')}>
      <FormField label="Full name">
        <input value={name} onChange={(event) => setName(event.target.value)} />
      </FormField>
      <FormField label="Phone" error="Invalid phone number.">
        <input value={phone} onChange={(event) => setPhone(event.target.value)} />
      </FormField>
    </SidePanel>
  )
}

describe('SidePanel and FormField', () => {
  it('starts in the first field, and keeps the focus while typing in another one', async () => {
    const { user } = renderPage(<Form />)

    expect(document.activeElement).toBe(screen.getByLabelText('Full name'))

    await user.click(screen.getByLabelText('Phone'))
    await user.type(screen.getByLabelText('Phone'), '+961')

    expect((screen.getByLabelText('Phone') as HTMLInputElement).value).toBe('+961')
    expect(screen.getByLabelText('Phone').getAttribute('aria-invalid')).toBe('true')
    expect(screen.getByRole('dialog', { name: 'Add patient' })).toBeTruthy()
  })
})
