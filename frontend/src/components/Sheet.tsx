// White container for tables and forms
import type { ReactNode } from 'react'
import styles from './Sheet.module.css'

interface SheetProps {
  children: ReactNode
  // padded for forms, not for tables
  padded?: boolean
}

export function Sheet({ children, padded = false }: SheetProps) {
  return <section className={`${styles.sheet} ${padded ? styles.padded : ''}`}>{children}</section>
}
