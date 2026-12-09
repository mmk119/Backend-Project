// Temporary login page, Rana replaces it
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { errorMessage } from '../../api/client'
import { useAuth } from '../../auth/AuthContext'
import { Button } from '../../components/Button'
import { FormField } from '../../components/FormField'
import { Sheet } from '../../components/Sheet'

export default function LoginPage() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [waiting, setWaiting] = useState(false)

  // page to go back to after login
  const from = (location.state as { from?: string } | null)?.from ?? '/dashboard'

  if (user) {
    return <Navigate to={from} replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setWaiting(true)

    try {
      await login(email, password)
      navigate(from, { replace: true })
    } catch (loginError) {
      setError(errorMessage(loginError))
      setWaiting(false)
    }
  }

  return (
    <div style={{ maxWidth: 400, margin: '10vh auto', padding: 'var(--space-4)' }}>
      <Sheet padded>
        <h1 style={{ marginBottom: 'var(--space-5)' }}>Log in</h1>
        <form onSubmit={handleSubmit}>
          <FormField label="Email">
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </FormField>
          <FormField label="Password" error={error || undefined}>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </FormField>
          <Button type="submit" disabled={waiting}>
            {waiting ? 'Logging in...' : 'Log in'}
          </Button>
        </form>
      </Sheet>
    </div>
  )
}
