// Doctors service: the rules. It checks the input, decides the errors,
// and calls the repository. It never uses req or res.
//
// Guarded by the database (the error handler turns them into clear answers):
// - a duplicate email (409)
// - a department that doesn't exist (404)
// - moving a head doctor to another department (409)
// - deleting a doctor who has appointments or admissions (409): deactivate them instead

import { parseId, parseInput } from '../../common/schemas'
import { HttpError } from '../../errors/HttpError'
import { buildPagination, type Pagination } from '../../utils/pagination'
import { createDoctorSchema, listDoctorsSchema, updateDoctorSchema } from './doctorSchema'
import { doctorRepository, type Doctor } from './doctorRepository'

export const doctorService = {
  async list(query: unknown): Promise<{ data: Doctor[]; pagination: Pagination }> {
    const filters = parseInput(listDoctorsSchema, query)
    const { rows, total } = await doctorRepository.findAll(filters)

    return { data: rows, pagination: buildPagination(filters.page, filters.limit, total) }
  },

  async getById(value: unknown): Promise<Doctor> {
    const id = parseId(value, 'Doctor id')
    const doctor = await doctorRepository.findById(id)

    if (!doctor) {
      throw new HttpError(404, 'Doctor not found.')
    }

    return doctor
  },

  async create(input: unknown): Promise<Doctor> {
    const doctor = parseInput(createDoctorSchema, input)
    return doctorRepository.create(doctor)
  },

  // To deactivate a doctor who left: PUT with { "isActive": false }
  async update(value: unknown, input: unknown): Promise<Doctor> {
    const id = parseId(value, 'Doctor id')
    const changes = parseInput(updateDoctorSchema, input)

    const doctor = await doctorRepository.findById(id)

    if (!doctor) {
      throw new HttpError(404, 'Doctor not found.')
    }

    const updatedDoctor = await doctorRepository.update(id, { ...doctor, ...changes })

    if (!updatedDoctor) {
      throw new HttpError(404, 'Doctor not found.')
    }

    return updatedDoctor
  },

  // Only for a doctor added by mistake. Their schedules and login account are deleted with them
  // (ON DELETE CASCADE). A doctor with history can't be deleted: the database answers 409.
  async delete(value: unknown): Promise<void> {
    const id = parseId(value, 'Doctor id')
    const deleted = await doctorRepository.delete(id)

    if (!deleted) {
      throw new HttpError(404, 'Doctor not found.')
    }
  },
}