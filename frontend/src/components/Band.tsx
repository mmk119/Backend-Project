// Status chip (wristband style)
import type { ReactNode } from 'react'
import styles from './Band.module.css'

export type BandTone = 'amber' | 'red' | 'blue' | 'green' | 'grey'

interface BandProps {
  tone: BandTone
  children: ReactNode
}

export function Band({ tone, children }: BandProps) {
  return (
    <span className={`${styles.band} ${styles[tone]}`}>
      <span className={styles.clasp} aria-hidden="true" />
      {children}
    </span>
  )
}
