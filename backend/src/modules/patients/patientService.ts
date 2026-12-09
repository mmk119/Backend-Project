// Patients service: the rules. It checks the input, decides the errors,
// and calls the repository. It never uses req or res.

import { parseId, parseInput } from '../../common/schemas'
import { HttpError } from '../../errors/HttpError'
import { buildPagination, type Pagination } from '../../utils/pagination'
import { createPatientSchema, listPatientsSchema, updatePatientSchema } from './patientSchema'
import { patientRepository, type Patient } from './patientRepository'

export const patientService = {
  async list(query: unknown): Promise<{ data: Patient[]; pagination: Pagination }> {
    const filters = parseInput(listPatientsSchema, query)
    const { rows, total } = await patientRepository.findAll(filters)

    return { data: rows, pagination: buildPagination(filters.page, filters.limit, total) }
  },

  async getById(value: unknown): Promise<Patient> {
    const id = parseId(value, 'Patient id')
    const patient = await patientRepository.findById(id)

    if (!patient) {
      throw new HttpError(404, 'Patient not found.')
    }

    return patient
  },

  // No duplicate check here: the database has UNIQUE (name, birth date, phone),
  // so it refuses a duplicate itself and the error handler sends 409.
  async create(input: unknown): Promise<Patient> {
    const patient = parseInput(createPatientSchema, input)
    return patientRepository.create(patient)
  },

  // PUT only sends the fields that change.
  // We load the patient, put the changes on top of it, and save everything.
  async update(value: unknown, input: unknown): Promise<Patient> {
    const id = parseId(value, 'Patient id')
    const changes = parseInput(updatePatientSchema, input)

    const patient = await patientRepository.findById(id)

    if (!patient) {
      throw new HttpError(404, 'Patient not found.')
    }

    // { ...old, ...new } = take all the old values, then replace the ones that changed
    const updatedPatient = await patientRepository.update(id, { ...patient, ...changes })

    if (!updatedPatient) {
      throw new HttpError(404, 'Patient not found.')
    }

    return updatedPatient
  },

  // A patient with appointments or admissions can't be deleted (ON DELETE RESTRICT).
  // The database refuses and the error handler sends 409. We keep medical history on purpose.
  async delete(value: unknown): Promise<void> {
    const id = parseId(value, 'Patient id')
    const deleted = await patientRepository.delete(id)

    if (!deleted) {
      throw new HttpError(404, 'Patient not found.')
    }
  },
}