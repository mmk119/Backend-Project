// Write a record for a completed appointment, or edit one
import { useState } from 'react'
import type { FormEvent } from 'react'
import { appointmentsApi } from '../../api/appointments'
import { errorMessage, fieldErrors } from '../../api/client'
import { medicalRecordsApi, type MedicalRecord } from '../../api/medicalRecords'
import { EntityPicker } from '../../components/EntityPicker'
import { FormField } from '../../components/FormField'
import { formatDateTime } from '../../components/format'
import styles from './MedicalRecordsPage.module.css'

export const RECORD_FORM_ID = 'record-form'

interface RecordFormProps {
  record: MedicalRecord | null
  onSaved: () => void
  onSavingChange: (saving: boolean) => void
}

// completed appointments that don't have a record yet, newest first, filtered by the patient's name
async function loadCompletedAppointments(search: string) {
  const [appointments, records] = await Promise.all([
    appointmentsApi.list({ status: 'Completed', sort: 'appointmentDateTime', order: 'desc', limit: 100 }),
    medicalRecordsApi.list({ limit: 100 }),
  ])
  const written = new Set(records.data.map((record) => record.appointmentId))
  const text = search.toLowerCase()

  return appointments.data
    .filter((a) => !written.has(a.appointmentId) && a.patientName.toLowerCase().includes(text))
    .slice(0, 10)
}

export function RecordForm({ record, onSaved, onSavingChange }: RecordFormProps) {
  const [appointmentId, setAppointmentId] = useState<number | null>(null)
  const [diagnosis, setDiagnosis] = useState(record?.diagnosis ?? '')
  const [treatment, setTreatment] = useState(record?.treatment ?? '')
  const [notes, setNotes] = useState(record?.notes ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    setFormError('')

    if (!record && appointmentId === null) {
      setErrors({ appointmentId: 'Choose the appointment.' })
      return
    }

    const fields = {
      diagnosis: diagnosis.trim(),
      treatment: treatment.trim() || null,
      notes: notes.trim() || null,
    }

    onSavingChange(true)
    try {
      if (record) {
        await medicalRecordsApi.update(record.recordId, fields)
      } else {
        await medicalRecordsApi.create({ appointmentId: appointmentId as number, ...fields })
      }
      onSaved()
    } catch (error) {
      const byField = fieldErrors(error)
      setErrors(byField)
      if (Object.keys(byField).length === 0) setFormError(errorMessage(error))
    } finally {
      onSavingChange(false)
    }
  }

  return (
    <form id={RECORD_FORM_ID} onSubmit={handleSubmit} noValidate>
      {formError && (
        <p className={styles.formError} role="alert">
          {formError}
        </p>
      )}

      {record ? (
        <p className={styles.visit}>
          <strong>{record.patientName}</strong> with {record.doctorName},{' '}
          {formatDateTime(record.appointmentDateTime)}
        </p>
      ) : (
        <EntityPicker
          label="Completed appointment"
          placeholder="Type the patient's name"
          load={loadCompletedAppointments}
          toOption={(a) => ({
            value: a.appointmentId,
            label: `${a.patientName}, ${formatDateTime(a.appointmentDateTime)}`,
            hint: a.doctorName,
          })}
          value={appointmentId}
          onChange={setAppointmentId}
          error={errors.appointmentId}
        />
      )}
      {!record && (
        <p className={styles.hint}>Only completed appointments without a record are listed.</p>
      )}

      <FormField label="Diagnosis" error={errors.diagnosis}>
        <input value={diagnosis} maxLength={255} onChange={(event) => setDiagnosis(event.target.value)} />
      </FormField>
      <FormField label="Treatment" optional error={errors.treatment}>
        <textarea value={treatment} maxLength={2000} onChange={(event) => setTreatment(event.target.value)} />
      </FormField>
      <FormField label="Notes" optional error={errors.notes}>
        <textarea value={notes} maxLength={2000} onChange={(event) => setNotes(event.target.value)} />
      </FormField>
    </form>
  )
}
