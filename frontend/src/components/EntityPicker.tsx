// Search and pick one item from the API (patient, doctor...)
import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { errorMessage } from '../api/client'
import fieldStyles from './FormField.module.css'
import styles from './EntityPicker.module.css'

export interface PickerOption {
  value: number
  label: string
  hint?: string
}

interface EntityPickerProps<T> {
  label: string
  load: (search: string) => Promise<T[]>
  toOption: (item: T) => PickerOption
  value: number | null
  onChange: (value: number | null, item: T | null) => void
  // label of the current value (edit forms)
  selectedLabel?: string
  placeholder?: string
  error?: string
  disabled?: boolean
  optional?: boolean
}

export function EntityPicker<T>({
  label,
  load,
  toOption,
  value,
  onChange,
  selectedLabel = '',
  placeholder = 'Type to search',
  error,
  disabled = false,
  optional = false,
}: EntityPickerProps<T>) {
  const id = useId()
  const listId = `${id}-list`
  const messageId = `${id}-message`

  const [chosenLabel, setChosenLabel] = useState(selectedLabel)
  const [text, setText] = useState(selectedLabel)
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<T[]>([])
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [active, setActive] = useState(0)

  // latest load function, without rerunning the search
  const loadRef = useRef(load)
  useEffect(() => {
    loadRef.current = load
  })

  // value picked in this input
  const pickedRef = useRef<number | null>(null)

  // sync when the value changes from outside
  useEffect(() => {
    if (value !== null && value === pickedRef.current) return

    pickedRef.current = null
    setChosenLabel(value === null ? '' : selectedLabel)
    setText(value === null ? '' : selectedLabel)
  }, [value, selectedLabel])

  // search 250 ms after typing stops
  useEffect(() => {
    if (!open) return

    let current = true
    const search = text === chosenLabel ? '' : text.trim()

    const timer = setTimeout(() => {
      setLoading(true)
      setLoadError('')

      loadRef
        .current(search)
        .then((result) => {
          if (current) {
            setItems(result)
            setActive(0)
          }
        })
        .catch((loadFailure: unknown) => {
          if (current) setLoadError(errorMessage(loadFailure))
        })
        .finally(() => {
          if (current) setLoading(false)
        })
    }, 250)

    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [open, text, chosenLabel])

  function choose(item: T) {
    const option = toOption(item)
    pickedRef.current = option.value
    setChosenLabel(option.label)
    setText(option.label)
    setOpen(false)
    onChange(option.value, item)
  }

  function clear() {
    setChosenLabel('')
    setText('')
    onChange(null, null)
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setOpen(true)
      setActive((index) => Math.min(index + 1, items.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((index) => Math.max(index - 1, 0))
    } else if (event.key === 'Enter' && open && items[active]) {
      event.preventDefault()
      choose(items[active])
    } else if (event.key === 'Escape' && open) {
      event.stopPropagation()
      setOpen(false)
      setText(chosenLabel)
    }
  }

  const options = items.map(toOption)

  return (
    <div className={fieldStyles.field}>
      <label className={fieldStyles.label} htmlFor={id}>
        {label}
        {optional && <span className={fieldStyles.optional}> (optional)</span>}
      </label>

      <div className={styles.box}>
        <input
          id={id}
          type="text"
          role="combobox"
          autoComplete="off"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && options[active] ? `${listId}-${active}` : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? messageId : undefined}
          value={text}
          placeholder={placeholder}
          disabled={disabled}
          onChange={(event) => {
            setText(event.target.value)
            setOpen(true)
          }}
          // an empty picker opens on focus, a filled one on click or typing
          onFocus={() => value === null && setOpen(true)}
          onClick={() => setOpen(true)}
          onBlur={() => {
            setOpen(false)
            setText(chosenLabel)
          }}
          onKeyDown={onKeyDown}
        />

        {value !== null && !disabled && (
          <button type="button" className={styles.clear} onClick={clear}>
            Clear
          </button>
        )}

        {open && (
          <ul id={listId} role="listbox" className={styles.list} aria-label={label}>
            {loading && options.length === 0 && <li className={styles.note}>Searching...</li>}
            {loadError && <li className={styles.noteError}>{loadError}</li>}
            {!loading && !loadError && options.length === 0 && (
              <li className={styles.note}>No matches. Try another name.</li>
            )}
            {options.map((option, index) => (
              <li
                key={option.value}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={option.value === value}
                className={`${styles.option} ${index === active ? styles.active : ''}`}
                // mousedown runs before the input blur
                onMouseDown={(event) => {
                  event.preventDefault()
                  choose(items[index])
                }}
                onMouseEnter={() => setActive(index)}
              >
                <span>{option.label}</span>
                {option.hint && <span className={styles.hint}>{option.hint}</span>}
              </li>
            ))}
          </ul>
        )}
      </div>

      {error && (
        <p id={messageId} className={fieldStyles.error}>
          {error}
        </p>
      )}
    </div>
  )
}
