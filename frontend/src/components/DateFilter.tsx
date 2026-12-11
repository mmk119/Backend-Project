// Date input for the filter bar
import { useId } from 'react'
import styles from './FilterBar.module.css'

interface DateFilterProps {
  label: string
  value: string
  onChange: (value: string) => void
}

export function DateFilter({ label, value, onChange }: DateFilterProps) {
  const id = useId()

  return (
    <div className={`${styles.field} ${styles.date}`}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      <input id={id} type="date" value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  )
}
