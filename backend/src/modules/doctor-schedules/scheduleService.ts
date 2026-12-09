// Doctor schedules service: the rules. It checks the input, decides the errors,
// and calls the repository. It never uses req or res.
//
// Guarded by the database (the error handler turns them into clear answers):
// - 2 shifts of the same doctor on the same day that overlap (EXCLUDE constraint, 409)
// - a doctor that doesn't exist (404)

import { parseId, parseInput } from '../../common/schemas'
import { HttpError } from '../../errors/HttpError'
import { buildPagination, type Pagination } from '../../utils/pagination'
import {
  createScheduleSchema,
  listSchedulesSchema,
  updateScheduleSchema,
} from './scheduleSchema'
import { scheduleRepository, type Schedule } from './scheduleRepository'

export const scheduleService = {
  async list(query: unknown): Promise<{ data: Schedule[]; pagination: Pagination }> {
    const filters = parseInput(listSchedulesSchema, query)
    const { rows, total } = await scheduleRepository.findAll(filters)

    return { data: rows, pagination: buildPagination(filters.page, filters.limit, total) }
  },

  async getById(value: unknown): Promise<Schedule> {
    const id = parseId(value, 'Schedule id')
    const schedule = await scheduleRepository.findById(id)

    if (!schedule) {
      throw new HttpError(404, 'Schedule not found.')
    }

    return schedule
  },

  async create(input: unknown): Promise<Schedule> {
    const shift = parseInput(createScheduleSchema, input)
    return scheduleRepository.create(shift)
  },

  async update(value: unknown, input: unknown): Promise<Schedule> {
    const id = parseId(value, 'Schedule id')
    const changes = parseInput(updateScheduleSchema, input)

    const schedule = await scheduleRepository.findById(id)

    if (!schedule) {
      throw new HttpError(404, 'Schedule not found.')
    }

    // The client may send only startTime or only endTime,
    // so we check the order after mixing the old values with the changes
    const newValues = { ...schedule, ...changes }

    if (newValues.endTime <= newValues.startTime) {
      throw new HttpError(400, 'End time must be after start time.')
    }

    const updatedSchedule = await scheduleRepository.update(id, newValues)

    if (!updatedSchedule) {
      throw new HttpError(404, 'Schedule not found.')
    }

    return updatedSchedule
  },

  async delete(value: unknown): Promise<void> {
    const id = parseId(value, 'Schedule id')
    const deleted = await scheduleRepository.delete(id)

    if (!deleted) {
      throw new HttpError(404, 'Schedule not found.')
    }
  },
}