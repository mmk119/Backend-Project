// Departments: tests for the validation rules. No database needed.

import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  createDepartmentSchema,
  listDepartmentsSchema,
  updateDepartmentSchema,
} from '../src/modules/departments/departmentSchema'

const validDepartment = { departmentName: 'Oncology', location: 'Floor 5, Block A' }

test('a department with a name and a location is valid', () => {
  assert.equal(createDepartmentSchema.safeParse(validDepartment).success, true)
})

test('a new department cannot get a head doctor yet', () => {
  const result = createDepartmentSchema.safeParse({ ...validDepartment, headDoctorId: 1 })
  assert.equal(result.success, false)
})

test('a department without a location is refused', () => {
  assert.equal(createDepartmentSchema.safeParse({ departmentName: 'Oncology' }).success, false)
})

test('the head doctor can be set or removed on update', () => {
  assert.equal(updateDepartmentSchema.safeParse({ headDoctorId: 3 }).success, true)
  assert.equal(updateDepartmentSchema.safeParse({ headDoctorId: null }).success, true)
})

test('an empty department update is refused', () => {
  assert.equal(updateDepartmentSchema.safeParse({}).success, false)
})

test('the department list sorts by id by default and refuses unknown sorts', () => {
  const result = listDepartmentsSchema.safeParse({})
  assert.equal(result.success && result.data.sort, 'departmentId')
  assert.equal(listDepartmentsSchema.safeParse({ sort: 'location' }).success, false)
})