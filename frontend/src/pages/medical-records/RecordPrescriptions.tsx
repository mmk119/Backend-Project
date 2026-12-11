// The medicines prescribed in one visit (added on the Prescriptions page)
import { useEffect, useState } from 'react'
import { errorMessage } from '../../api/client'
import { prescriptionsApi, type Prescription } from '../../api/prescriptions'
import styles from './MedicalRecordsPage.module.css'

export function RecordPrescriptions({ recordId }: { recordId: number }) {
  const [items, setItems] = useState<Prescription[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let current = true
    prescriptionsApi
      .list({ recordId, limit: 50 })
      .then((page) => {
        if (current) setItems(page.data)
      })
      .catch((loadError: unknown) => {
        if (current) setError(errorMessage(loadError))
      })
    return () => {
      current = false
    }
  }, [recordId])

  return (
    <section className={styles.prescriptions}>
      <h3>Prescriptions in this visit</h3>
      {error && <p className={styles.muted}>{error}</p>}
      {!error && items === null && <p className={styles.muted}>Loading...</p>}
      {items?.length === 0 && <p className={styles.muted}>No medicines prescribed in this visit.</p>}
      {items && items.length > 0 && (
        <ul>
          {items.map((item) => (
            <li key={item.prescriptionId}>
              <strong>{item.medicineName}</strong>
              <span>
                {item.dosage}, {item.frequency.toLowerCase()}, for {item.durationDays}{' '}
                {item.durationDays === 1 ? 'day' : 'days'}
              </span>
              {item.instructions && <span className={styles.muted}>{item.instructions}</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
