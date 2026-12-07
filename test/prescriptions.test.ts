// Prescriptions: tests for the validation rules and the "own prescriptions" rule. No database needed.

import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  createPrescriptionSchema,
  updatePrescriptionSchema,
} from '../src/modules/prescriptions/prescriptionSchema'
import { isOtherDoctorsPrescription } from '../src/modules/prescriptions/prescriptionService'

const validPrescription = {
  recordId: 1,
  itemId: 2,
  dosage: '500 mg',
  frequency: 'Every 6 hours',
  durationDays: 5,
}

test('a prescription with a record, a medicine and how to take it is valid', () => {
  assert.equal(createPrescriptionSchema.safeParse(validPrescription).success, true)
})

test('a duration of 0 days is refused', () => {
  assert.equal(createPrescriptionSchema.safeParse({ ...validPrescription, durationDays: 0 }).success, false)
})

test('the client cannot send the item category', () => {
  const result = createPrescriptionSchema.safeParse({ ...validPrescription, itemCategory: 'Equipment' })
  assert.equal(result.success, false)
})

test('a prescription cannot be moved to another visit', () => {
  assert.equal(updatePrescriptionSchema.safeParse({ recordId: 2 }).success, false)
})

test("a doctor can't touch another doctor's prescription, a pharmacist can read any", () => {
  const doctorOne = { role: 'Doctor' as const, doctorId: 1 }
  const pharmacist = { role: 'Pharmacist' as const, doctorId: null }
  assert.equal(isOtherDoctorsPrescription({ doctorId: 3 }, doctorOne), true)
  assert.equal(isOtherDoctorsPrescription({ doctorId: 3 }, pharmacist), false)
})