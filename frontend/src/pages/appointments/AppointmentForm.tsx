// Book, edit, or change the status of an appointment
import { useState } from 'react'
import type { FormEvent } from 'react'
import {
  APPOINTMENT_STATUSES,
  appointmentsApi,
  type Appointment,
  type AppointmentChanges,
  type AppointmentStatus,
} from '../../api/appointments'
import { errorMessage, fieldErrors } from '../../api/client'
import { doctorsApi } from '../../api/doctors'
import { patientsApi } from '../../api/patients'
import { EntityPicker } from '../../components/EntityPicker'
import { FormField } from '../../components/FormField'
import { AppointmentDetails } from './AppointmentDetails'
import { STATUS_LABELS } from './statusLabels'
import { DoctorShifts } from './DoctorShifts'
import styles from './AppointmentsPage.module.css'

export const APPOINTMENT_FORM_ID = 'appointment-form'

// book: new appointment, edit: Admin or Receptionist, status: the doctor of the appointment
export type FormMode = 'book' | 'edit' | 'status'

interface AppointmentFormProps {
  mode: FormMode
  appointment: Appointment | null
  onSaved: () => void
  onSavingChange: (saving: boolean) => void
}

// "2026-12-15T10:00" for the min of the date input
function nowLocal(): string {
  const now = new Date()
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset())
  return now.toISOString().slice(0, 16)
}

function loadPatients(search: string) {
  return patientsApi.list({ search, limit: 10 }).then((page) => page.data)
}

function loadDoctors(search: string) {
  return doctorsApi.list({ search, isActive: true, limit: 10 }).then((page) => page.data)
}

export function AppointmentForm({ mode, appointment, onSaved, onSavingChange }: AppointmentFormProps) {
  const [patientId, setPatientId] = useState<number | null>(appointment?.patientId ?? null)
  const [doctorId, setDoctorId] = useState<number | null>(appointment?.doctorId ?? null)
  const [dateTime, setDateTime] = useState(appointment?.appointmentDateTime.slice(0, 16) ?? '')
  const [reason, setReason] = useState(appointment?.reason ?? '')
  const [status, setStatus] = useState<AppointmentStatus>(appointment?.status ?? 'Scheduled')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')

  // only the fields that changed, so an old time isn't sent again
  function changes(original: Appointment): AppointmentChanges {
    if (mode === 'status') return { status }

    const result: AppointmentChanges = {}
    if (doctorId !== null && doctorId !== original.doctorId) result.doctorId = doctorId
    if (dateTime !== original.appointmentDateTime.slice(0, 16)) result.appointmentDateTime = dateTime
    if ((reason.trim() || null) !== original.reason) result.reason = reason.trim() || null
    if (status !== original.status) result.status = status
    return result
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    setFormError('')

    if (mode === 'book' && (patientId === null || doctorId === null)) {
      setErrors({
        ...(patientId === null && { patientId: 'Choose a patient.' }),
        ...(doctorId === null && { doctorId: 'Choose a doctor.' }),
      })
      return
    }

    if (appointment && Object.keys(changes(appointment)).length === 0) {
      setFormError('Nothing changed yet.')
      return
    }

    onSavingChange(true)
    try {
      if (appointment) {
        await appointmentsApi.update(appointment.appointmentId, changes(appointment))
      } else {
        await appointmentsApi.create({
          patientId: patientId as number,
          doctorId: doctorId as number,
          appointmentDateTime: dateTime,
          reason: reason.trim() || null,
        })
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

  const statusField = (
    <FormField label="Status" error={errors.status}>
      <select value={status} onChange={(event) => setStatus(event.target.value as AppointmentStatus)}>
        {APPOINTMENT_STATUSES.map((value) => (
          <option key={value} value={value}>
            {STATUS_LABELS[value]}
          </option>
        ))}
      </select>
    </FormField>
  )

  return (
    <form id={APPOINTMENT_FORM_ID} onSubmit={handleSubmit} noValidate>
      {formError && (
        <p className={styles.formError} role="alert">
          {formError}
        </p>
      )}

      {mode === 'status' && appointment ? (
        <>
          <AppointmentDetails appointment={appointment} />
          {statusField}
        </>
      ) : (
        <>
          {mode === 'book' ? (
            <EntityPicker
              label="Patient"
              load={loadPatients}
              toOption={(patient) => ({ value: patient.patientId, label: patient.fullName, hint: patient.contactNumber })}
              value={patientId}
              onChange={setPatientId}
              error={errors.patientId}
            />
          ) : (
            <p className={styles.patientLine}>
              Patient: <strong>{appointment?.patientName}</strong>
            </p>
          )}

          <EntityPicker
            label="Doctor"
            load={loadDoctors}
            toOption={(doctor) => ({ value: doctor.doctorId, label: doctor.fullName, hint: doctor.specialization })}
            value={doctorId}
            selectedLabel={appointment?.doctorName}
            onChange={setDoctorId}
            error={errors.doctorId}
          />

          <FormField label="Date and time" error={errors.appointmentDateTime}>
            <input
              type="datetime-local"
              min={nowLocal()}
              value={dateTime}
              onChange={(event) => setDateTime(event.target.value)}
            />
          </FormField>
          <DoctorShifts doctorId={doctorId} />

          <FormField label="Reason" optional error={errors.reason}>
            <textarea value={reason} maxLength={255} onChange={(event) => setReason(event.target.value)} />
          </FormField>

          {mode === 'edit' && statusField}
        </>
      )}
    </form>
  )
}
