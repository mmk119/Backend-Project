import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { patientsApi } from '../api/patients'
import { pageOf } from '../test/pageOf'
import { renderPage } from '../test/renderPage'
import { server } from '../test/server'
import { DataTable } from './DataTable'
import { SearchInput } from './SearchInput'
import { useListPage } from './useListPage'

function PatientList() {
  const list = useListPage(patientsApi.list)

  return (
    <>
      <SearchInput
        label="Search patients"
        value={list.params.search ?? ''}
        onChange={(search) => list.setParams({ search })}
      />
      <DataTable
        columns={[{ key: 'name', header: 'Name', render: (patient) => patient.fullName }]}
        rows={list.rows}
        rowKey={(patient) => patient.patientId}
        loading={list.loading}
        error={list.error}
        empty="No patients match this search."
      />
    </>
  )
}

describe('useListPage', () => {
  it('loads the rows, and sends the URL values to the API', async () => {
    const searches: (string | null)[] = []

    server.use(
      http.get('*/api/patients', ({ request }) => {
        const url = new URL(request.url)
        searches.push(url.searchParams.get('search'))
        return url.searchParams.get('search')
          ? HttpResponse.json(pageOf([]))
          : HttpResponse.json(pageOf([{ patientId: 1, fullName: 'Nour Saad' }]))
      }),
    )

    const { user } = renderPage(<PatientList />, { route: '/patients?page=1' })

    expect(await screen.findByText('Nour Saad')).toBeTruthy()

    await user.type(screen.getByLabelText('Search patients'), 'zzz')

    expect(await screen.findByText('No patients match this search.')).toBeTruthy()
    expect(searches).toEqual([null, 'zzz'])
  })
})
