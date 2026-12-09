// Add or edit a patient
import { useState } from 'react'
import type { FormEvent } from 'react'
import { errorMessage, fieldErrors } from '../../api/client'
import { patientsApi, type Gender, type Patient, type PatientInput } from '../../api/patients'
import { FormField } from '../../components/FormField'
import { todayIso } from '../../components/format'
import styles from './PatientsPage.module.css'

export const PATIENT_FORM_ID = 'patient-form'

interface PatientFormProps {
  patient: Patient | null
  readOnly: boolean
  onSaved: (patient: Patient) => void
  onSavingChange: (saving: boolean) => void
}

// the form keeps text only, empty optional fields become null when saving
type FormValues = Record<keyof PatientInput, string>

function toValues(patient: Patient | null): FormValues {
  return {
    fullName: patient?.fullName ?? '',
    dob: patient?.dob ?? '',
    gender: patient?.gender ?? '',
    contactNumber: patient?.contactNumber ?? '',
    address: patient?.address ?? '',
    insuranceProvider: patient?.insuranceProvider ?? '',
    insurancePolicyNumber: patient?.insurancePolicyNumber ?? '',
    emergencyContactName: patient?.emergencyContactName ?? '',
    emergencyContactPhone: patient?.emergencyContactPhone ?? '',
    allergies: patient?.allergies ?? '',
  }
}

function toInput(values: FormValues): PatientInput {
  const orNull = (value: string) => (value.trim() === '' ? null : value.trim())

  return {
    fullName: values.fullName.trim(),
    dob: values.dob,
    gender: values.gender as Gender,
    contactNumber: values.contactNumber.trim(),
    address: orNull(values.address),
    insuranceProvider: orNull(values.insuranceProvider),
    insurancePolicyNumber: orNull(values.insurancePolicyNumber),
    emergencyContactName: orNull(values.emergencyContactName),
    emergencyContactPhone: orNull(values.emergencyContactPhone),
    allergies: orNull(values.allergies),
  }
}

export function PatientForm({ patient, readOnly, onSaved, onSavingChange }: PatientFormProps) {
  const [values, setValues] = useState(() => toValues(patient))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')

  function change(field: keyof FormValues) {
    return (event: { target: { value: string } }) =>
      setValues((current) => ({ ...current, [field]: event.target.value }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    setFormError('')
    onSavingChange(true)

    try {
      const input = toInput(values)
      const saved = patient
        ? await patientsApi.update(patient.patientId, input)
        : await patientsApi.create(input)
      onSaved(saved)
    } catch (error) {
      const byField = fieldErrors(error)
      setErrors(byField)
      // a 400 with field errors shows them under the fields, anything else on top
      if (Object.keys(byField).length === 0) setFormError(errorMessage(error))
    } finally {
      onSavingChange(false)
    }
  }

  return (
    <form id={PATIENT_FORM_ID} onSubmit={handleSubmit} noValidate>
      {formError && (
        <p className={styles.formError} role="alert">
          {formError}
        </p>
      )}

      <fieldset className={styles.fieldset} disabled={readOnly}>
        <FormField label="Full name" error={errors.fullName}>
          <input value={values.fullName} onChange={change('fullName')} autoComplete="off" />
        </FormField>

        <div className={styles.row}>
          <FormField label="Date of birth" error={errors.dob}>
            <input type="date" max={todayIso()} value={values.dob} onChange={change('dob')} />
          </FormField>
          <FormField label="Gender" error={errors.gender}>
            <select value={values.gender} onChange={change('gender')}>
              <option value="">Choose</option>
              <option value="Female">Female</option>
              <option value="Male">Male</option>
            </select>
          </FormField>
        </div>

        <FormField label="Phone" error={errors.contactNumber}>
          <input type="tel" value={values.contactNumber} onChange={change('contactNumber')} placeholder="+961 3 123 456" />
        </FormField>

        <FormField label="Address" optional error={errors.address}>
          <input value={values.address} onChange={change('address')} />
        </FormField>

        <h3 className={styles.section}>Insurance</h3>
        <div className={styles.row}>
          <FormField label="Provider" optional error={errors.insuranceProvider}>
            <input value={values.insuranceProvider} onChange={change('insuranceProvider')} />
          </FormField>
          <FormField label="Policy number" optional error={errors.insurancePolicyNumber}>
            <input value={values.insurancePolicyNumber} onChange={change('insurancePolicyNumber')} />
          </FormField>
        </div>

        <h3 className={styles.section}>Emergency contact</h3>
        <div className={styles.row}>
          <FormField label="Name" optional error={errors.emergencyContactName}>
            <input value={values.emergencyContactName} onChange={change('emergencyContactName')} />
          </FormField>
          <FormField label="Phone" optional error={errors.emergencyContactPhone}>
            <input type="tel" value={values.emergencyContactPhone} onChange={change('emergencyContactPhone')} />
          </FormField>
        </div>

        <FormField label="Allergies" optional error={errors.allergies}>
          <textarea value={values.allergies} onChange={change('allergies')} placeholder="Penicillin, peanuts..." />
        </FormField>
      </fieldset>
    </form>
  )
}
