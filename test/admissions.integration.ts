import assert from 'node:assert/strict'
import { before, after, test } from 'node:test'
import { randomUUID } from 'node:crypto'
import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import jwt from 'jsonwebtoken'

import { app } from '../src/app'
import { pool } from '../src/db/database'
import { env } from '../src/config/env'

const prefix = `admission-test-${randomUUID()}`

let server: Server | undefined
let baseUrl: string
let adminCookie: string
let pharmacistCookie: string
let doctorCookie: string
let doctorId: number
let otherDoctorId: number
let roomId: number
let roomNumber: string

const patientIds: number[] = []
const bedIds: number[] = []

let localDatabaseVerified = false

function createCookie(userId: number): string {
  const token = jwt.sign({}, env.jwtSecret, {
    subject: String(userId),
    expiresIn: '15m',
    algorithm: 'HS256',
  })

  return `access_token=${token}`
}

async function request(
  path: string,
  method = 'GET',
  body?: object,
  cookie?: string,
): Promise<Response> {
  const headers: Record<string, string> = {}

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  if (cookie) {
    headers.Cookie = cookie
  }

  return fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body === undefined
      ? undefined
      : JSON.stringify(body),
  })
}

function admissionInput(
  patientId: number,
  bedId: number,
  assignedDoctorId = doctorId,
) {
  return {
    patientId,
    bedId,
    doctorId: assignedDoctorId,
    reason: prefix,
  }
}

async function admit(
  patientId: number,
  bedId: number,
  assignedDoctorId = doctorId,
) {
  const response = await request(
    '/admissions',
    'POST',
    admissionInput(patientId, bedId, assignedDoctorId),
    adminCookie,
  )

  assert.equal(response.status, 201)

  const body = await response.json()

  return body.data
}

async function removeTestAdmissions(): Promise<void> {
  await pool.query(
    'DELETE FROM Admissions WHERE PatientID = ANY($1::int[])',
    [patientIds],
  )
}

before(async () => {
  assert.notEqual(env.nodeEnv, 'production')

  assert.ok(
    ['localhost', '127.0.0.1', '::1'].includes(env.db.host),
    'Integration tests require a local database.',
  )

  localDatabaseVerified = true

  // Reuse existing test seed accounts without changing them.
  const users = await pool.query<{
    id: number
    role: string
    doctorId: number | null
  }>(`
    SELECT
      UserID AS id,
      Role::text AS role,
      DoctorID AS "doctorId"
    FROM Users
    WHERE IsActive = TRUE
    ORDER BY UserID
  `)

  const admin = users.rows.find((u) => u.role === 'Admin')

  const pharmacist = users.rows.find(
    (u) => u.role === 'Pharmacist',
  )

  const doctors = await pool.query<{ id: number }>(`
    SELECT DoctorID AS id
    FROM Doctors
    WHERE IsActive = TRUE
    ORDER BY DoctorID
  `)

  const doctor = users.rows.find(
    (u) => u.role === 'Doctor'
      && doctors.rows.some((d) => d.id === u.doctorId),
  )

  assert.ok(admin, 'A seeded Admin is required.')
  assert.ok(pharmacist, 'A seeded Pharmacist is required.')
  assert.ok(doctor?.doctorId, 'A linked Doctor is required.')

  doctorId = doctor.doctorId

  const otherDoctor = doctors.rows.find(
    (d) => d.id !== doctorId,
  )

  assert.ok(otherDoctor, 'Two active doctors are required.')

  otherDoctorId = otherDoctor.id

  adminCookie = createCookie(admin.id)
  pharmacistCookie = createCookie(pharmacist.id)
  doctorCookie = createCookie(doctor.id)

  // Create an isolated room using an existing valid room type.
  roomNumber = randomUUID().replace(/-/g, '').slice(0, 10)

  const room = await pool.query<{ id: number }>(
    `INSERT INTO Rooms
       (RoomNumber, Floor, RoomType, DepartmentID)
     SELECT $1, Floor, RoomType, DepartmentID
     FROM Rooms
     ORDER BY RoomID
     LIMIT 1
     RETURNING RoomID AS id`,
    [roomNumber],
  )

  assert.equal(room.rows.length, 1, 'A seeded room is required.')

  roomId = room.rows[0].id

  // Create isolated beds and patients.
  for (let i = 0; i < 3; i++) {
    const bed = await pool.query<{ id: number }>(
      `INSERT INTO Beds (RoomID, BedNumber)
       VALUES ($1, $2)
       RETURNING BedID AS id`,
      [roomId, `TEST-${i}`],
    )

    bedIds.push(bed.rows[0].id)

    const patient = await pool.query<{ id: number }>(
      `INSERT INTO Patients
         (FullName, DOB, Gender, ContactNumber)
       VALUES ($1, '2000-01-01', 'Male', '70000000')
       RETURNING PatientID AS id`,
      [`${prefix}-${i}`],
    )

    patientIds.push(patient.rows[0].id)
  }

  server = app.listen(0, '127.0.0.1')

  await new Promise<void>((resolve, reject) => {
    server!.once('listening', resolve)
    server!.once('error', reject)
  })

  const address = server.address() as AddressInfo
  baseUrl = `http://127.0.0.1:${address.port}/api`
})

after(async () => {
  try {
    if (localDatabaseVerified) {
      await removeTestAdmissions()

      await pool.query(
        'DELETE FROM Beds WHERE BedID = ANY($1::int[])',
        [bedIds],
      )

      if (roomId) {
        await pool.query(
          'DELETE FROM Rooms WHERE RoomID = $1 AND RoomNumber = $2',
          [roomId, roomNumber],
        )
      }

      await pool.query(
        'DELETE FROM Patients WHERE PatientID = ANY($1::int[])',
        [patientIds],
      )
    }
  } finally {
    try {
      if (server) {
        const runningServer = server

        await new Promise<void>((resolve, reject) => {
          runningServer.close((error) => {
            if (error) reject(error)
            else resolve()
          })

          runningServer.closeAllConnections()
        })
      }
    } finally {
      await pool.end()
    }
  }
})

test('Admissions requires authentication', async () => {
  const response = await request('/admissions')
  assert.equal(response.status, 401)
})

test('Pharmacist cannot access admissions', async () => {
  const response = await request(
    '/admissions', 'GET', undefined, pharmacistCookie,
  )

  assert.equal(response.status, 403)
})

test('Admin creates and reads an admission', async () => {
  try {
    const admission = await admit(patientIds[0], bedIds[0])

    assert.equal(admission.status, 'Active')
    assert.equal(admission.dischargeDate, null)
    assert.equal(admission.patientId, patientIds[0])

    const response = await request(
      `/admissions/${admission.admissionId}`,
      'GET', undefined, adminCookie,
    )

    assert.equal(response.status, 200)
    assert.equal(response.headers.get('cache-control'), 'no-store')

    const body = await response.json()
    assert.equal(body.data.admissionId, admission.admissionId)
  } finally {
    await removeTestAdmissions()
  }
})

test('Admission list supports filtering and pagination', async () => {
  try {
    await admit(patientIds[0], bedIds[0])

    const response = await request(
      `/admissions?roomId=${roomId}&status=Active&page=1&limit=1`,
      'GET', undefined, adminCookie,
    )

    assert.equal(response.status, 200)

    const body = await response.json()

    assert.equal(body.data.length, 1)
    assert.equal(body.pagination.total, 1)
    assert.equal(body.pagination.limit, 1)
  } finally {
    await removeTestAdmissions()
  }
})

test('Concurrent admissions cannot occupy the same bed', async () => {
  try {
    const responses = await Promise.all([
      request(
        '/admissions', 'POST',
        admissionInput(patientIds[0], bedIds[0]),
        adminCookie,
      ),
      request(
        '/admissions', 'POST',
        admissionInput(patientIds[1], bedIds[0]),
        adminCookie,
      ),
    ])

    assert.deepEqual(
      responses.map((r) => r.status).sort(),
      [201, 409],
    )

    const conflict = responses.find((r) => r.status === 409)!
    assert.equal((await conflict.json()).error, 'Bed is already occupied.')

    const result = await pool.query<{ total: number }>(
      `SELECT COUNT(*)::int AS total
       FROM Admissions
       WHERE BedID = $1 AND DischargeDate IS NULL`,
      [bedIds[0]],
    )

    assert.equal(result.rows[0].total, 1)
  } finally {
    await removeTestAdmissions()
  }
})

test('Concurrent admissions cannot admit the same patient twice', async () => {
  try {
    const responses = await Promise.all([
      request(
        '/admissions', 'POST',
        admissionInput(patientIds[0], bedIds[0]),
        adminCookie,
      ),
      request(
        '/admissions', 'POST',
        admissionInput(patientIds[0], bedIds[1]),
        adminCookie,
      ),
    ])

    assert.deepEqual(
      responses.map((r) => r.status).sort(),
      [201, 409],
    )

    const conflict = responses.find((r) => r.status === 409)!

    assert.equal(
      (await conflict.json()).error,
      'Patient is already admitted.',
    )
  } finally {
    await removeTestAdmissions()
  }
})

test('Doctor cannot access another doctors admission', async () => {
  try {
    const admission = await admit(
      patientIds[0], bedIds[0], otherDoctorId,
    )

    const response = await request(
      `/admissions/${admission.admissionId}`,
      'GET', undefined, doctorCookie,
    )

    assert.equal(response.status, 403)

    const list = await request(
      `/admissions?roomId=${roomId}&doctorId=${otherDoctorId}`,
      'GET', undefined, doctorCookie,
    )

    assert.equal(list.status, 200)
    assert.equal((await list.json()).data.length, 0)
  } finally {
    await removeTestAdmissions()
  }
})

test('Doctor cannot admit a patient for another doctor', async () => {
  const response = await request(
    '/admissions',
    'POST',
    admissionInput(patientIds[0], bedIds[0], otherDoctorId),
    doctorCookie,
  )

  assert.equal(response.status, 403)
})

test('Admin can update an active admission', async () => {
  try {
    const admission = await admit(patientIds[0], bedIds[0])

    const response = await request(
      `/admissions/${admission.admissionId}`,
      'PUT',
      {
        reason: 'Updated test reason',
        bedId: bedIds[1],
      },
      adminCookie,
    )

    assert.equal(response.status, 200)

    const body = await response.json()

    assert.equal(body.data.reason, 'Updated test reason')
    assert.equal(body.data.bedId, bedIds[1])
  } finally {
    await removeTestAdmissions()
  }
})

test('An occupied bed is absent from available beds', async () => {
  try {
    await admit(patientIds[0], bedIds[0])

    const response = await request(
      `/admissions/available-beds?roomId=${roomId}`,
      'GET', undefined, adminCookie,
    )

    assert.equal(response.status, 200)

    const body = await response.json()

    assert.equal(body.pagination.total, 2)

    assert.ok(
      body.data.every(
        (bed: { bedId: number }) => bed.bedId !== bedIds[0],
      ),
    )
  } finally {
    await removeTestAdmissions()
  }
})

test('Discharge releases the bed and preserves admission history', async () => {
  try {
    const admission = await admit(patientIds[0], bedIds[0])

    const response = await request(
      `/admissions/${admission.admissionId}/discharge`,
      'POST', {}, adminCookie,
    )

    assert.equal(response.status, 200)

    const body = await response.json()

    assert.equal(body.data.status, 'Discharged')
    assert.ok(body.data.dischargeDate)

    const available = await request(
      `/admissions/available-beds?roomId=${roomId}`,
      'GET', undefined, adminCookie,
    )

    assert.equal(available.status, 200)

    const beds = await available.json()

    assert.ok(
      beds.data.some(
        (bed: { bedId: number }) => bed.bedId === bedIds[0],
      ),
    )

    // A different patient can now occupy the released bed.
    await admit(patientIds[1], bedIds[0])

    const history = await request(
      `/admissions/${admission.admissionId}`,
      'GET', undefined, adminCookie,
    )

    assert.equal(history.status, 200)
    assert.equal((await history.json()).data.status, 'Discharged')
  } finally {
    await removeTestAdmissions()
  }
})

test('Concurrent discharge succeeds only once', async () => {
  try {
    const admission = await admit(patientIds[0], bedIds[0])
    const path = `/admissions/${admission.admissionId}/discharge`

    const responses = await Promise.all([
      request(path, 'POST', {}, adminCookie),
      request(path, 'POST', {}, adminCookie),
    ])

    assert.deepEqual(
      responses.map((r) => r.status).sort(),
      [200, 409],
    )
  } finally {
    await removeTestAdmissions()
  }
})

test('Discharged admission cannot be updated or deleted', async () => {
  try {
    const admission = await admit(patientIds[0], bedIds[0])
    const path = `/admissions/${admission.admissionId}`

    const discharge = await request(
      `${path}/discharge`, 'POST', {}, adminCookie,
    )

    assert.equal(discharge.status, 200)

    const update = await request(
      path, 'PUT', { reason: 'Invalid update' }, adminCookie,
    )

    assert.equal(update.status, 409)

    const deletion = await request(
      path, 'DELETE', undefined, adminCookie,
    )

    assert.equal(deletion.status, 409)
  } finally {
    await removeTestAdmissions()
  }
})

test('Admin can delete a mistaken active admission', async () => {
  try {
    const admission = await admit(patientIds[0], bedIds[0])
    const path = `/admissions/${admission.admissionId}`

    const response = await request(
      path, 'DELETE', undefined, adminCookie,
    )

    assert.equal(response.status, 204)
    assert.equal(await response.text(), '')

    const missing = await request(
      path, 'GET', undefined, adminCookie,
    )

    assert.equal(missing.status, 404)
  } finally {
    await removeTestAdmissions()
  }
})

test('Invalid admission input returns HTTP 400', async () => {
  const response = await request(
    '/admissions',
    'POST',
    {
      patientId: -1,
      bedId: bedIds[0],
      doctorId,
      reason: '',
    },
    adminCookie,
  )

  assert.equal(response.status, 400)
})

test('Failed bed transfer preserves original admission data', async () => {
  try {
    const first = await admit(patientIds[0], bedIds[0])

    await admit(patientIds[1], bedIds[1])

    const response = await request(
      `/admissions/${first.admissionId}`,
      'PUT',
      {
        bedId: bedIds[1],
        reason: 'This change must be rolled back',
      },
      adminCookie,
    )

    assert.equal(response.status, 409)
    assert.equal(
      (await response.json()).error,
      'Bed is already occupied.',
    )

    const current = await request(
      `/admissions/${first.admissionId}`,
      'GET',
      undefined,
      adminCookie,
    )

    assert.equal(current.status, 200)

    const body = await current.json()

    assert.equal(body.data.bedId, bedIds[0])
    assert.equal(body.data.reason, first.reason)
    assert.equal(body.data.status, 'Active')
  } finally {
    await removeTestAdmissions()
  }
})

test('Pagination preserves total when requested page is empty', async () => {
  try {
    await admit(patientIds[0], bedIds[0])

    const response = await request(
      `/admissions?roomId=${roomId}&page=100&limit=1`,
      'GET',
      undefined,
      adminCookie,
    )

    assert.equal(response.status, 200)

    const body = await response.json()

    assert.deepEqual(body.data, [])
    assert.equal(body.pagination.total, 1)
    assert.equal(body.pagination.totalPages, 1)
    assert.equal(body.pagination.page, 100)
  } finally {
    await removeTestAdmissions()
  }
})

test('Concurrent admission updates preserve both changes', async () => {
  try {
    const admission = await admit(patientIds[0], bedIds[0])
    const path = `/admissions/${admission.admissionId}`

    const responses = await Promise.all([
      request(
        path,
        'PUT',
        { reason: 'Concurrent update' },
        adminCookie,
      ),
      request(
        path,
        'PUT',
        { bedId: bedIds[1] },
        adminCookie,
      ),
    ])

    assert.deepEqual(
      responses.map((response) => response.status),
      [200, 200],
    )

    const current = await request(
      path, 'GET', undefined, adminCookie,
    )

    assert.equal(current.status, 200)

    const body = await current.json()

    assert.equal(body.data.reason, 'Concurrent update')
    assert.equal(body.data.bedId, bedIds[1])
  } finally {
    await removeTestAdmissions()
  }
})
