import { test } from 'node:test'
import assert from 'node:assert/strict'

import {
  createAdmissionSchema,
  updateAdmissionSchema,
  dischargeAdmissionSchema,
  listAdmissionsSchema,
  listAvailableBedsSchema,
} from '../src/modules/admissions/admissionSchema'

import {
  ensureOwnership,
} from '../src/modules/admissions/admissionService'

import { HttpError } from '../src/errors/HttpError'

const valid = {
  patientId: 1,
  bedId: 2,
  doctorId: 3,
  reason: 'Observation',
}

test('Valid admission input', () => {
  assert.equal(createAdmissionSchema.safeParse(valid).success, true)
})

for (const field of ['patientId', 'bedId', 'doctorId']) {
  for (const value of [0, -1, 1.5, '1', null, 2147483648]) {
    test(`Reject ${field}: ${value}`, () => {
      assert.equal(
        createAdmissionSchema.safeParse({
          ...valid, [field]: value,
        }).success,
        false,
      )
    })
  }
}

for (const reason of ['', '   ', 'a'.repeat(256), null]) {
  test(`Reject invalid reason: ${String(reason).slice(0, 10)}`, () => {
    assert.equal(
      createAdmissionSchema.safeParse({
        ...valid, reason,
      }).success,
      false,
    )
  })
}

for (const field of [
  'admissionId', 'status', 'admissionDate', 'dischargeDate',
]) {
  test(`Reject client-controlled ${field}`, () => {
    assert.equal(
      createAdmissionSchema.safeParse({
        ...valid, [field]: 1,
      }).success,
      false,
    )
  })
}

test('Trim admission reason', () => {
  assert.equal(
    createAdmissionSchema.parse({
      ...valid, reason: '  Observation  ',
    }).reason,
    'Observation',
  )
})

test('Reject empty update', () => {
  assert.equal(updateAdmissionSchema.safeParse({}).success, false)
})

test('Reject patient reassignment', () => {
  assert.equal(
    updateAdmissionSchema.safeParse({ patientId: 2 }).success,
    false,
  )
})

test('Accept bed transfer', () => {
  assert.equal(
    updateAdmissionSchema.safeParse({ bedId: 2 }).success,
    true,
  )
})

test('Discharge accepts empty body', () => {
  assert.equal(dischargeAdmissionSchema.safeParse({}).success, true)
})

test('Reject client-controlled discharge date', () => {
  assert.equal(
    dischargeAdmissionSchema.safeParse({
      dischargeDate: '2026-12-06',
    }).success,
    false,
  )
})

test('Pagination defaults', () => {
  const query = listAdmissionsSchema.parse({})
  assert.equal(query.page, 1)
  assert.equal(query.limit, 10)
  assert.equal(query.order, 'desc')
})

test('Reject excessive page size', () => {
  assert.equal(
    listAdmissionsSchema.safeParse({ limit: '101' }).success,
    false,
  )
})

test('Reject reversed date range', () => {
  assert.equal(
    listAdmissionsSchema.safeParse({
      from: '2026-12-10',
      to: '2026-12-01',
    }).success,
    false,
  )
})

for (const sort of ['__proto__', 'constructor', 'password', 'id DESC']) {
  test(`Reject unsafe sorting: ${sort}`, () => {
    assert.equal(listAdmissionsSchema.safeParse({ sort }).success, false)
  })
}

test('Reject unknown status', () => {
  assert.equal(
    listAdmissionsSchema.safeParse({ status: 'Cancelled' }).success,
    false,
  )
})

test('Reject invalid bed filter', () => {
  assert.equal(
    listAvailableBedsSchema.safeParse({ roomId: '-1' }).success,
    false,
  )
})

test('Doctor can access own admission', () => {
  assert.doesNotThrow(() =>
    ensureOwnership(3, { role: 'Doctor', doctorId: 3 }),
  )
})

test('Doctor cannot access another doctors admission', () => {
  assert.throws(
    () => ensureOwnership(3, { role: 'Doctor', doctorId: 4 }),
    (error: unknown) =>
      error instanceof HttpError && error.status === 403,
  )
})

test('Admin bypasses ownership restriction', () => {
  assert.doesNotThrow(() =>
    ensureOwnership(3, { role: 'Admin', doctorId: null }),
  )
})