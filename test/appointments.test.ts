// Appointments: tests for the validation rules and the "finished" rule. No database needed.

import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  createAppointmentSchema,
  listAppointmentsSchema,
  updateAppointmentSchema,
} from '../src/modules/appointments/appointmentSchema'
import {
  isFinished,
  isOtherDoctorsAppointment,
  onlyStatusChanged,
} from '../src/modules/appointments/appointmentService'
// A date one year from now, so these tests never go out of date
const nextYear = new Date().getFullYear() + 1
const futureTime = `${nextYear}-03-02T13:00`

const validBooking = { patientId: 12, doctorId: 1, appointmentDateTime: futureTime }

test('a booking with patient, doctor and a future time is valid', () => {
  assert.equal(createAppointmentSchema.safeParse(validBooking).success, true)
})

test('a booking in the past is refused', () => {
  const result = createAppointmentSchema.safeParse({ ...validBooking, appointmentDateTime: '2020-01-06T13:00' })
  assert.equal(result.success, false)
  assert.equal(result.error?.issues[0].message, 'Appointment time must be in the future.')
})

test('the time must look like YYYY-MM-DDTHH:MM', () => {
  assert.equal(createAppointmentSchema.safeParse({ ...validBooking, appointmentDateTime: '07/12/2026 13:00' }).success, false)
  assert.equal(createAppointmentSchema.safeParse({ ...validBooking, appointmentDateTime: `${nextYear}-02-30T10:00` }).success, false)
})

test('the client cannot choose the status when booking', () => {
  assert.equal(createAppointmentSchema.safeParse({ ...validBooking, status: 'Completed' }).success, false)
})

test('ids in the body must be real numbers, not text', () => {
  assert.equal(createAppointmentSchema.safeParse({ ...validBooking, patientId: '12' }).success, false)
})

test('an update can change only the status', () => {
  assert.equal(updateAppointmentSchema.safeParse({ status: 'Cancelled' }).success, true)
})

test('an update cannot move the appointment to another patient', () => {
  assert.equal(updateAppointmentSchema.safeParse({ patientId: 3 }).success, false)
})

test('an empty update is refused', () => {
  assert.equal(updateAppointmentSchema.safeParse({}).success, false)
})

test('a status that is not in the database ENUM is refused', () => {
  assert.equal(updateAppointmentSchema.safeParse({ status: 'Done' }).success, false)
})

test('Scheduled is the only status that is not finished', () => {
  assert.equal(isFinished('Scheduled'), false)
  assert.equal(isFinished('Completed'), true)
  assert.equal(isFinished('Cancelled'), true)
  assert.equal(isFinished('NoShow'), true)
})

test('the list query turns doctorId from text into a number', () => {
  assert.equal(listAppointmentsSchema.parse({ doctorId: '3' }).doctorId, 3)
  assert.equal(listAppointmentsSchema.safeParse({ doctorId: 'abc' }).success, false)
})

test('the list query refuses from after to', () => {
  assert.equal(listAppointmentsSchema.safeParse({ from: '2026-12-10', to: '2026-12-01' }).success, false)
  assert.equal(listAppointmentsSchema.safeParse({ from: '2026-12-01', to: '2026-12-10' }).success, true)
})

test('the list query sorts by appointment time by default', () => {
  assert.equal(listAppointmentsSchema.parse({}).sort, 'appointmentDateTime')
})

// The doctor rules (a doctor only works with their own appointments, and only changes the status)

const doctorOne = { role: 'Doctor' as const, doctorId: 1 }
const receptionist = { role: 'Receptionist' as const, doctorId: null }

test("a doctor can't open another doctor's appointment", () => {
  assert.equal(isOtherDoctorsAppointment({ doctorId: 2 }, doctorOne), true)
  assert.equal(isOtherDoctorsAppointment({ doctorId: 1 }, doctorOne), false)
})

test('other roles can open any appointment', () => {
  assert.equal(isOtherDoctorsAppointment({ doctorId: 2 }, receptionist), false)
})

test('a doctor may send only the status', () => {
  assert.equal(onlyStatusChanged({ status: 'Completed' }), true)
  assert.equal(onlyStatusChanged({ status: 'Completed', reason: 'Checkup' }), false)
  assert.equal(onlyStatusChanged({ appointmentDateTime: futureTime }), false)
})