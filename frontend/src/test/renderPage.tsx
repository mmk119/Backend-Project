// Render a page logged in as a role, for the tests
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactElement } from 'react'
import { MemoryRouter } from 'react-router'
import type { Role, User } from '../api/auth'
import { AuthProvider } from '../auth/AuthContext'
import { ToastProvider } from '../components/Toast'

// same users as the database seed
export const TEST_USERS: Record<Role, User> = {
  Admin: testUser(1, 'admin@hospital.lb', 'Admin'),
  Receptionist: testUser(2, 'reception@hospital.lb', 'Receptionist'),
  Pharmacist: testUser(3, 'pharmacy@hospital.lb', 'Pharmacist'),
  Doctor: { ...testUser(4, 'k.haddad@hospital.lb', 'Doctor'), doctorId: 1 },
  Nurse: { ...testUser(5, 'r.hamdan@hospital.lb', 'Nurse'), nurseId: 1 },
}

function testUser(id: number, email: string, role: Role): User {
  return {
    id,
    email,
    role,
    doctorId: null,
    nurseId: null,
    isActive: true,
    createdAt: '2026-12-01T09:00:00.000Z',
  }
}

interface RenderPageOptions {
  // null = logged out
  role?: Role | null
  route?: string
}

export function renderPage(page: ReactElement, { role = 'Admin', route = '/' }: RenderPageOptions = {}) {
  const user = userEvent.setup()
  const loggedIn = role === null ? null : TEST_USERS[role]

  const result = render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider initialUser={loggedIn}>
        <ToastProvider>{page}</ToastProvider>
      </AuthProvider>
    </MemoryRouter>,
  )

  return { user, ...result }
}
