// Departments service: the rules. It checks the input, decides the errors,
// and calls the repository. It never uses req or res.
//
// Most department rules are guarded by the database, and the error handler turns them into 409:
// - a duplicate name (UNIQUE)
// - a head doctor from another department (composite foreign key)
// - a doctor who already heads another department (UNIQUE)
// - deleting a department that still has doctors, nurses or rooms (ON DELETE RESTRICT)

import { parseId, parseInput } from '../../common/schemas'
import { HttpError } from '../../errors/HttpError'
import { buildPagination, type Pagination } from '../../utils/pagination'
import {
  createDepartmentSchema,
  listDepartmentsSchema,
  updateDepartmentSchema,
} from './departmentSchema'
import { departmentRepository, type Department } from './departmentRepository'

export const departmentService = {
  async list(query: unknown): Promise<{ data: Department[]; pagination: Pagination }> {
    const filters = parseInput(listDepartmentsSchema, query)
    const { rows, total } = await departmentRepository.findAll(filters)

    return { data: rows, pagination: buildPagination(filters.page, filters.limit, total) }
  },

  async getById(value: unknown): Promise<Department> {
    const id = parseId(value, 'Department id')
    const department = await departmentRepository.findById(id)

    if (!department) {
      throw new HttpError(404, 'Department not found.')
    }

    return department
  },

  async create(input: unknown): Promise<Department> {
    const department = parseInput(createDepartmentSchema, input)
    return departmentRepository.create(department)
  },

  // PUT only sends the fields that change: load, put the changes on top, save everything
  async update(value: unknown, input: unknown): Promise<Department> {
    const id = parseId(value, 'Department id')
    const changes = parseInput(updateDepartmentSchema, input)

    const department = await departmentRepository.findById(id)

    if (!department) {
      throw new HttpError(404, 'Department not found.')
    }

    const updatedDepartment = await departmentRepository.update(id, { ...department, ...changes })

    if (!updatedDepartment) {
      throw new HttpError(404, 'Department not found.')
    }

    return updatedDepartment
  },

  async delete(value: unknown): Promise<void> {
    const id = parseId(value, 'Department id')
    const deleted = await departmentRepository.delete(id)

    if (!deleted) {
      throw new HttpError(404, 'Department not found.')
    }
  },
}