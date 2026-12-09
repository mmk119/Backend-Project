import { http, HttpResponse } from 'msw'
import { TEST_USERS } from '../renderPage'

// any seed email with Password123!
export const authHandlers = [
  http.post('*/api/auth/login', async ({ request }) => {
    const body = (await request.json()) as { email: string; password: string }
    const user = Object.values(TEST_USERS).find((testUser) => testUser.email === body.email)

    if (!user || body.password !== 'Password123!') {
      return HttpResponse.json({ error: 'Invalid email or password.' }, { status: 401 })
    }

    return HttpResponse.json({ data: user })
  }),

  http.post('*/api/auth/logout', () => new HttpResponse(null, { status: 204 })),

  // logged out by default
  http.get('*/api/auth/me', () =>
    HttpResponse.json({ error: 'Authentication required.' }, { status: 401 }),
  ),

  http.post('*/api/auth/refresh', () =>
    HttpResponse.json({ error: 'Refresh token is required.' }, { status: 401 }),
  ),

  http.post('*/api/auth/register', async ({ request }) => {
    const body = (await request.json()) as { email: string; role: string }
    return HttpResponse.json(
      {
        data: {
          id: 50,
          email: body.email,
          role: body.role,
          doctorId: null,
          nurseId: null,
          isActive: true,
          createdAt: '2026-12-09T09:00:00.000Z',
        },
      },
      { status: 201 },
    )
  }),
]
