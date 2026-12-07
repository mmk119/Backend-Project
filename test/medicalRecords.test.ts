// Medical records: tests for the validation rules and the "own records" rule. No database needed.

import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  createRecordSchema,
  listRecordsSchema,
  updateRecordSchema,
} from '../src/modules/medical-records/medicalRecordSchema'
import { isOtherDoctorsRecord } from '../src/modules/medical-records/medicalRecordService'

const validRecord = { appointmentId: 5, diagnosis: 'Seasonal flu' }

test('a record with an appointment and a diagnosis is valid', () => {
  assert.equal(createRecordSchema.safeParse(validRecord).success, true)
})

test('a record without a diagnosis is refused', () => {
  assert.equal(createRecordSchema.safeParse({ appointmentId: 5 }).success, false)
})

test('the client cannot choose the date the record was written', () => {
  const result = createRecordSchema.safeParse({ ...validRecord, dateRecorded: '2026-01-01' })
  assert.equal(result.success, false)
})

test('a record cannot be moved to another appointment', () => {
  assert.equal(updateRecordSchema.safeParse({ appointmentId: 6 }).success, false)
})

test('the record list shows the newest first and refuses from after to', () => {
  const result = listRecordsSchema.safeParse({})
  assert.equal(result.success && result.data.order, 'desc')
  assert.equal(listRecordsSchema.safeParse({ from: '2026-12-31', to: '2026-01-01' }).success, false)
})

test("a doctor can't open another doctor's record, other roles can", () => {
  const doctorOne = { role: 'Doctor' as const, doctorId: 1 }
  const nurse = { role: 'Nurse' as const, doctorId: null }
  assert.equal(isOtherDoctorsRecord({ doctorId: 2 }, doctorOne), true)
  assert.equal(isOtherDoctorsRecord({ doctorId: 1 }, doctorOne), false)
  assert.equal(isOtherDoctorsRecord({ doctorId: 2 }, nurse), false)
})