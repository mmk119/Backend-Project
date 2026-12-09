// Search box, calls onChange 300 ms after the user stops typing
import { useEffect, useId, useState } from 'react'
import styles from './FilterBar.module.css'

interface SearchInputProps {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
}

export function SearchInput({ label, value, onChange, placeholder }: SearchInputProps) {
  const id = useId()
  const [text, setText] = useState(value)
  const [shownValue, setShownValue] = useState(value)

  // sync with the URL (back button)
  if (value !== shownValue) {
    setShownValue(value)
    setText(value)
  }

  useEffect(() => {
    const trimmed = text.trim()
    if (trimmed === value) return

    const timer = setTimeout(() => onChange(trimmed), 300)
    return () => clearTimeout(timer)
  }, [text, value, onChange])

  return (
    <div className={`${styles.field} ${styles.search}`}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        type="search"
        value={text}
        placeholder={placeholder}
        onChange={(event) => setText(event.target.value)}
      />
    </div>
  )
}
