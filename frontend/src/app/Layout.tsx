// Sidebar and page content
import { useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext'
import { Band, type BandTone } from '../components/Band'
import { NAV } from './nav'
import styles from './Layout.module.css'

const ROLE_TONE: Record<string, BandTone> = {
  Admin: 'blue',
  Doctor: 'green',
  Nurse: 'green',
  Receptionist: 'amber',
  Pharmacist: 'grey',
}

export function Layout() {
  const { user, hasRole, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [menuPath, setMenuPath] = useState(location.pathname)

  // close the mobile menu after navigation
  if (menuPath !== location.pathname) {
    setMenuPath(location.pathname)
    setMenuOpen(false)
  }

  async function handleLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  const groups = NAV.map((group) => ({
    ...group,
    links: group.links.filter((link) => hasRole(...link.roles)),
  })).filter((group) => group.links.length > 0)

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <div className={styles.top}>
          <div className={styles.brand}>
            <svg className={styles.mark} viewBox="0 0 32 32" aria-hidden="true">
              <rect width="32" height="32" rx="7" fill="currentColor" opacity="0.16" />
              <rect x="13" y="7" width="6" height="18" rx="1.5" fill="currentColor" />
              <rect x="7" y="13" width="18" height="6" rx="1.5" fill="currentColor" />
            </svg>
            <span>
              Hospital
              <br />
              Management System
            </span>
          </div>
          <button
            type="button"
            className={styles.menuButton}
            aria-expanded={menuOpen}
            aria-controls="main-menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            Menu
          </button>
        </div>

        <nav id="main-menu" className={`${styles.nav} ${menuOpen ? styles.navOpen : ''}`}>
          {groups.map((group) => (
            <div key={group.title} className={styles.group}>
              <p className={styles.groupTitle}>{group.title}</p>
              <ul>
                {group.links.map((link) => (
                  <li key={link.to}>
                    <NavLink
                      to={link.to}
                      className={({ isActive }) => `${styles.link} ${isActive ? styles.active : ''}`}
                    >
                      {link.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {user && (
            <div className={styles.badge}>
              <span className={styles.slot} aria-hidden="true" />
              <p className={styles.badgeLabel}>Logged in as</p>
              <p className={styles.email}>{user.email}</p>
              <div className={styles.badgeRow}>
                <Band tone={ROLE_TONE[user.role] ?? 'grey'}>{user.role}</Band>
                <button type="button" className={styles.logout} onClick={handleLogout}>
                  Log out
                </button>
              </div>
            </div>
          )}
        </nav>
      </aside>

      <main className={styles.main}>
        <div className={styles.content}>
          <Outlet />
        </div>
      </main>
    </div>
  )
}
