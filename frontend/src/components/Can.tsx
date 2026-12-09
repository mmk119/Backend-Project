// Show content only to some roles
import type { ReactNode } from 'react'
import type { Role } from '../api/auth'
import { useAuth } from '../auth/AuthContext'

interface CanProps {
  roles: Role[]
  children: ReactNode
}

export function Can({ roles, children }: CanProps) {
  const { hasRole } = useAuth()
  return hasRole(...roles) ? <>{children}</> : null
}
