// Doctors: tests for the validation rules. No database needed.

import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  createDoctorSchema,
  listDoctorsSchema,
  updateDoctorSchema,
} from '../src/modules/doctors/doctorSchema'

const validDoctor = {
  fullName: 'Lina Mansour',
  specialization: 'Oncologist',
  email: 'L.Mansour@Hospital.lb',
  contactNumber: '+961 3 555 666',
  consultationFee: 75.5,
  departmentId: 1,
}

test('a doctor with all the fields is valid, and the email is saved in lowercase', () => {
  const result = createDoctorSchema.safeParse(validDoctor)
  assert.equal(result.success && result.data.email, 'l.mansour@hospital.lb')
})

test('a negative fee is refused', () => {
  assert.equal(createDoctorSchema.safeParse({ ...validDoctor, consultationFee: -5 }).success, false)
})

test('a fee with more than 2 decimals is refused', () => {
  assert.equal(createDoctorSchema.safeParse({ ...validDoctor, consultationFee: 10.555 }).success, false)
})

test('isActive is not accepted when creating, only when updating', () => {
  assert.equal(createDoctorSchema.safeParse({ ...validDoctor, isActive: false }).success, false)
  assert.equal(updateDoctorSchema.safeParse({ isActive: false }).success, true)
})

test('the doctor list turns the URL text into a number and a boolean', () => {
  const result = listDoctorsSchema.safeParse({ departmentId: '2', isActive: 'false' })
  assert.equal(result.success, true)
  assert.equal(result.success && result.data.departmentId, 2)
  assert.equal(result.success && result.data.isActive, false)
})

test('the doctor list refuses a departmentId that is not a number', () => {
  assert.equal(listDoctorsSchema.safeParse({ departmentId: '1 OR 1=1' }).success, false)
})