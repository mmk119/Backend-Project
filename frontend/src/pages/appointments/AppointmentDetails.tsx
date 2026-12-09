// Read only view of one appointment
import type { Appointment } from '../../api/appointments'
import { formatDateTime } from '../../components/format'
import { AppointmentStatusBand } from './AppointmentStatusBand'
import styles from './AppointmentsPage.module.css'

export function AppointmentDetails({ appointment }: { appointment: Appointment }) {
  return (
    <dl className={styles.details}>
      <dt>Patient</dt>
      <dd>{appointment.patientName}</dd>
      <dt>Doctor</dt>
      <dd>{appointment.doctorName}</dd>
      <dt>Date and time</dt>
      <dd>{formatDateTime(appointment.appointmentDateTime)}</dd>
      <dt>Reason</dt>
      <dd>{appointment.reason ?? <span className={styles.muted}>None</span>}</dd>
      <dt>Status</dt>
      <dd>
        <AppointmentStatusBand status={appointment.status} />
      </dd>
    </dl>
  )
}
