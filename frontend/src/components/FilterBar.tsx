// Row for the search box and filters above a table
import type { ReactNode } from 'react'
import styles from './FilterBar.module.css'

export function FilterBar({ children }: { children: ReactNode }) {
  return <div className={styles.bar}>{children}</div>
}
