// Patients: tests for the validation rules. No database needed,
// we only check what the schemas accept and refuse.

import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  createPatientSchema,
  listPatientsSchema,
  updatePatientSchema,
} from '../src/modules/patients/patientSchema'

const validPatient = {
  fullName: 'Nour Saad',
  dob: '1999-04-03',
  gender: 'Female',
  contactNumber: '+961 70 123 456',
}

test('a patient with only the required fields is valid', () => {
  assert.equal(createPatientSchema.safeParse(validPatient).success, true)
})

test('optional fields can be sent as null', () => {
  const result = createPatientSchema.safeParse({ ...validPatient, allergies: null, address: null })
  assert.equal(result.success, true)
})

test('a birth date in the future is refused', () => {
  const result = createPatientSchema.safeParse({ ...validPatient, dob: '2099-01-01' })
  assert.equal(result.success, false)
})

test('a date that does not exist is refused', () => {
  assert.equal(createPatientSchema.safeParse({ ...validPatient, dob: '2001-02-30' }).success, false)
})

test('gender must be exactly Male or Female', () => {
  assert.equal(createPatientSchema.safeParse({ ...validPatient, gender: 'female' }).success, false)
})

test('an unknown field is refused, so typos are not silently ignored', () => {
  assert.equal(createPatientSchema.safeParse({ ...validPatient, nickname: 'N' }).success, false)
})

test('a missing required field is refused', () => {
  const { fullName: _fullName, ...withoutName } = validPatient
  assert.equal(createPatientSchema.safeParse(withoutName).success, false)
})

test('a name longer than the database column is refused', () => {
  assert.equal(createPatientSchema.safeParse({ ...validPatient, fullName: 'a'.repeat(101) }).success, false)
})

test('an update with one field is valid', () => {
  assert.equal(updatePatientSchema.safeParse({ contactNumber: '+961 71 999 999' }).success, true)
})

test('an empty update is refused with a clear message', () => {
  const result = updatePatientSchema.safeParse({})
  assert.equal(result.success, false)
  assert.equal(result.error?.issues[0].message, 'Send at least one field to update.')
})

test('the list query gets page 1, limit 10 and sort by id by default', () => {
  const query = listPatientsSchema.parse({})
  assert.equal(query.page, 1)
  assert.equal(query.limit, 10)
  assert.equal(query.sort, 'patientId')
  assert.equal(query.order, 'asc')
})

test('the list query refuses a limit over 100', () => {
  assert.equal(listPatientsSchema.safeParse({ limit: '500' }).success, false)
})

test('the list query only sorts by the allowed columns', () => {
  assert.equal(listPatientsSchema.safeParse({ sort: 'dob' }).success, true)
  assert.equal(listPatientsSchema.safeParse({ sort: 'password' }).success, false)
})

test('the list query refuses unknown filters', () => {
  assert.equal(listPatientsSchema.safeParse({ foo: '1' }).success, false)
})