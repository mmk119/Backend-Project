// Date input in the filter bar
import { useId } from 'react'
import styles from './AppointmentsPage.module.css'

interface DateFilterProps {
  label: string
  value: string
  onChange: (value: string) => void
}

export function DateFilter({ label, value, onChange }: DateFilterProps) {
  const id = useId()

  return (
    <div className={styles.dateFilter}>
      <label htmlFor={id}>{label}</label>
      <input id={id} type="date" value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  )
}
