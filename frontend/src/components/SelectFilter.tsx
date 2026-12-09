// Dropdown filter, an empty value means all
import { useId } from 'react'
import styles from './FilterBar.module.css'

export interface Option {
  value: string
  label: string
}

interface SelectFilterProps {
  label: string
  value: string
  options: Option[]
  onChange: (value: string) => void
  allLabel?: string
}

export function SelectFilter({ label, value, options, onChange, allLabel = 'All' }: SelectFilterProps) {
  const id = useId()

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">{allLabel}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  )
}
