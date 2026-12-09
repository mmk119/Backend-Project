import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { server } from '../test/server'
import { ApiError, apiRequest, fieldErrors } from './client'
import { departmentsApi } from './departments'

describe('apiRequest', () => {
  it('throws an ApiError with the API message and status', async () => {
    server.use(
      http.post('*/api/departments', () =>
        HttpResponse.json({ error: 'Department already exists.' }, { status: 409 }),
      ),
    )

    const error = await departmentsApi
      .create({ departmentName: 'Cardiology', location: 'Floor 2' })
      .catch((caught: unknown) => caught)

    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).status).toBe(409)
    expect((error as ApiError).message).toBe('Department already exists.')
  })

  it('turns the field errors of a 400 into { field: message }', async () => {
    server.use(
      http.post('*/api/departments', () =>
        HttpResponse.json(
          {
            error: 'Validation failed.',
            details: [
              { field: 'departmentName', message: 'Too short.' },
              { field: 'departmentName', message: 'Second message is ignored.' },
              { field: 'location', message: 'Required.' },
            ],
          },
          { status: 400 },
        ),
      ),
    )

    const error = await departmentsApi
      .create({ departmentName: 'C', location: '' })
      .catch((caught: unknown) => caught)

    expect(fieldErrors(error)).toEqual({ departmentName: 'Too short.', location: 'Required.' })
  })

  it('refreshes the session once after a 401, then tries again', async () => {
    let calls = 0
    let refreshed = false

    server.use(
      http.get('*/api/departments', () => {
        calls += 1
        return refreshed
          ? HttpResponse.json({ data: [], pagination: { total: 0, page: 1, limit: 10, totalPages: 0 } })
          : HttpResponse.json({ error: 'Authentication required.' }, { status: 401 })
      }),
      http.post('*/api/auth/refresh', () => {
        refreshed = true
        return HttpResponse.json({ data: {} })
      }),
    )

    const page = await departmentsApi.list()

    expect(page.data).toEqual([])
    expect(calls).toBe(2)
  })

  it('leaves empty values out of the query string', async () => {
    let url = ''

    server.use(
      http.get('*/api/patients', ({ request }) => {
        url = request.url
        return HttpResponse.json({ data: [], pagination: { total: 0, page: 1, limit: 10, totalPages: 0 } })
      }),
    )

    await apiRequest('/patients', { query: { page: 2, search: '', gender: undefined, sort: 'dob' } })

    expect(new URL(url).search).toBe('?page=2&sort=dob')
  })
})
