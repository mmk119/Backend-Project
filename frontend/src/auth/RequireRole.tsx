// Protect a page by login and role
import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import type { Role } from '../api/auth'
import { useAuth } from './AuthContext'
import styles from './RequireRole.module.css'

interface RequireRoleProps {
  roles?: Role[]
  children: ReactNode
}

export function RequireRole({ roles, children }: RequireRoleProps) {
  const { user, loading, hasRole } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <p className={styles.message} role="status">
        Checking your session...
      </p>
    )
  }

  if (!user) {
    // come back here after login
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  }

  if (roles && !hasRole(...roles)) {
    return (
      <div className={styles.noAccess}>
        <h1>You don't have access to this page</h1>
        <p>
          Your role ({user.role}) can't open it. If you need it, ask an Admin to check your
          account.
        </p>
      </div>
    )
  }

  return <>{children}</>
}
