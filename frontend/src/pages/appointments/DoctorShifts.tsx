// The shifts of the chosen doctor, shown under the date field
import { useEffect, useState } from 'react'
import { schedulesApi, type Schedule } from '../../api/schedules'
import styles from './AppointmentsPage.module.css'

const DAY_ORDER = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

export function DoctorShifts({ doctorId }: { doctorId: number | null }) {
  const [shifts, setShifts] = useState<Schedule[] | null>(null)

  useEffect(() => {
    if (doctorId === null) return

    let current = true
    schedulesApi
      .list({ doctorId, limit: 100 })
      .then((page) => {
        if (current) setShifts(page.data)
      })
      .catch(() => {
        if (current) setShifts(null)
      })

    return () => {
      current = false
    }
  }, [doctorId])

  if (doctorId === null || shifts === null) return null

  if (shifts.length === 0) {
    return <p className={styles.shifts}>This doctor has no shifts yet, so they can't be booked.</p>
  }

  const sorted = [...shifts].sort(
    (a, b) => DAY_ORDER.indexOf(a.dayOfWeek) - DAY_ORDER.indexOf(b.dayOfWeek) || a.startTime.localeCompare(b.startTime),
  )

  return (
    <div className={styles.shifts}>
      <p>Works on:</p>
      <ul>
        {sorted.map((shift) => (
          <li key={shift.scheduleId}>
            {shift.dayOfWeek}, {shift.startTime.slice(0, 5)} to {shift.endTime.slice(0, 5)}
          </li>
        ))}
      </ul>
    </div>
  )
}
