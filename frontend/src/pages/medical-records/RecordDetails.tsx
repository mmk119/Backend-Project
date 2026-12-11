// Read only view of one record
import type { MedicalRecord } from '../../api/medicalRecords'
import { formatDateTime } from '../../components/format'
import styles from './MedicalRecordsPage.module.css'

export function RecordDetails({ record }: { record: MedicalRecord }) {
  const none = <span className={styles.muted}>None</span>

  return (
    <dl className={styles.details}>
      <dt>Patient</dt>
      <dd>{record.patientName}</dd>
      <dt>Doctor</dt>
      <dd>{record.doctorName}</dd>
      <dt>Visit</dt>
      <dd>{formatDateTime(record.appointmentDateTime)}</dd>
      <dt>Diagnosis</dt>
      <dd>{record.diagnosis}</dd>
      <dt>Treatment</dt>
      <dd className={styles.text}>{record.treatment ?? none}</dd>
      <dt>Notes</dt>
      <dd className={styles.text}>{record.notes ?? none}</dd>
      <dt>Written</dt>
      <dd>{formatDateTime(record.dateRecorded)}</dd>
    </dl>
  )
}
