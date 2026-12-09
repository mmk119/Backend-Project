// Confirm dialog before delete or discharge
import { useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Button } from './Button'
import styles from './ConfirmDialog.module.css'

interface ConfirmDialogProps {
  open: boolean
  title: string
  message?: ReactNode
  confirmLabel: string
  onConfirm: () => void | Promise<void>
  onCancel: () => void
  tone?: 'danger' | 'primary'
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  onConfirm,
  onCancel,
  tone = 'danger',
}: ConfirmDialogProps) {
  const titleId = useId()
  const cancelRef = useRef<HTMLButtonElement>(null)
  const [working, setWorking] = useState(false)

  const onCancelRef = useRef(onCancel)
  useEffect(() => {
    onCancelRef.current = onCancel
  })

  useEffect(() => {
    if (!open) return

    // focus Cancel first
    cancelRef.current?.focus()

    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onCancelRef.current()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  if (!open) return null

  async function confirm() {
    setWorking(true)
    try {
      await onConfirm()
    } finally {
      setWorking(false)
    }
  }

  return (
    <div className={styles.layer}>
      <div className={styles.backdrop} aria-hidden="true" />
      <div
        className={`${styles.dialog} ${styles[tone]}`}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        {message && <div className={styles.message}>{message}</div>}
        <div className={styles.actions}>
          <Button ref={cancelRef} variant="quiet" onClick={onCancel} disabled={working}>
            Cancel
          </Button>
          <Button variant={tone} onClick={confirm} disabled={working}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  )
}
