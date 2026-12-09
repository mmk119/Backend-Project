// Doctor schedules: tests for the validation rules. No database needed.

import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  createScheduleSchema,
  listSchedulesSchema,
  updateScheduleSchema,
} from '../src/modules/doctor-schedules/scheduleSchema'

const validShift = { doctorId: 1, dayOfWeek: 'Tuesday', startTime: '08:00', endTime: '12:30' }

test('a shift with a doctor, a day and 2 times is valid', () => {
  assert.equal(createScheduleSchema.safeParse(validShift).success, true)
})

test('a shift that ends before it starts is refused', () => {
  const result = createScheduleSchema.safeParse({ ...validShift, startTime: '14:00', endTime: '09:00' })
  assert.equal(result.success, false)
})

test('a day that does not exist is refused', () => {
  assert.equal(createScheduleSchema.safeParse({ ...validShift, dayOfWeek: 'Funday' }).success, false)
})

test('a time that does not exist is refused', () => {
  assert.equal(createScheduleSchema.safeParse({ ...validShift, endTime: '25:00' }).success, false)
})

test('an update can send only one of the times', () => {
  assert.equal(updateScheduleSchema.safeParse({ endTime: '13:00' }).success, true)
})

test('the schedule list accepts a doctor and a day', () => {
  assert.equal(listSchedulesSchema.safeParse({ doctorId: '1', dayOfWeek: 'Monday' }).success, true)
})