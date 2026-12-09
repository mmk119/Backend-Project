import type { PoolClient } from 'pg'
import { pool } from '../../db/database'
import { withTransaction } from '../../db/transaction'
import { getOffset } from '../../utils/pagination'
import type {
  AdmissionStatus,
  CreateAdmissionInput,
  ListAdmissionsQuery,
  ListAvailableBedsQuery,
} from './admissionSchema'

export interface Admission {
  admissionId: number
  patientId: number
  patientName: string
  doctorId: number
  doctorName: string
  bedId: number
  bedNumber: string
  roomId: number
  roomNumber: string
  departmentId: number
  admissionDate: string
  dischargeDate: string | null
  reason: string
  status: AdmissionStatus
}

export interface AvailableBed {
  bedId: number
  bedNumber: string
  roomId: number
  roomNumber: string
  roomType: string
  floor: number
  departmentId: number
}

export interface AdmissionChanges {
  bedId: number
  doctorId: number
  reason: string
}

const columns = `
  a.AdmissionID AS "admissionId",
  a.PatientID AS "patientId",
  p.FullName AS "patientName",
  a.DoctorID AS "doctorId",
  d.FullName AS "doctorName",
  a.BedID AS "bedId",
  b.BedNumber AS "bedNumber",
  r.RoomID AS "roomId",
  r.RoomNumber AS "roomNumber",
  r.DepartmentID AS "departmentId",
  a.AdmissionDate AS "admissionDate",
  a.DischargeDate AS "dischargeDate",
  a.Reason AS "reason",
  CASE
    WHEN a.DischargeDate IS NULL THEN 'Active'
    ELSE 'Discharged'
  END AS "status"
`

const tables = `
  FROM Admissions a
  JOIN Patients p ON p.PatientID = a.PatientID
  JOIN Doctors d ON d.DoctorID = a.DoctorID
  JOIN Beds b ON b.BedID = a.BedID
  JOIN Rooms r ON r.RoomID = b.RoomID
`

const filters = `
  WHERE ($1::int IS NULL OR a.PatientID = $1)
    AND ($2::int IS NULL OR a.DoctorID = $2)
    AND ($3::int IS NULL OR a.BedID = $3)
    AND ($4::int IS NULL OR b.RoomID = $4)
    AND ($5::int IS NULL OR r.DepartmentID = $5)
    AND (
      $6::text IS NULL
      OR ($6 = 'Active' AND a.DischargeDate IS NULL)
      OR ($6 = 'Discharged' AND a.DischargeDate IS NOT NULL)
    )
    AND (
      $7::text IS NULL
      OR strpos(lower(p.FullName), lower($7)) > 0
      OR strpos(lower(d.FullName), lower($7)) > 0
      OR strpos(lower(a.Reason), lower($7)) > 0
    )
    AND ($8::date IS NULL OR a.AdmissionDate >= $8)
    AND ($9::date IS NULL OR a.AdmissionDate < $9::date + 1)
`

const sortColumns = {
  admissionId: 'a.AdmissionID',
  admissionDate: 'a.AdmissionDate',
  dischargeDate: 'a.DischargeDate',
}

const availableBedFilters = `
  WHERE ($1::int IS NULL OR b.RoomID = $1)
    AND ($2::int IS NULL OR r.DepartmentID = $2)
    AND NOT EXISTS (
      SELECT 1
      FROM Admissions a
      WHERE a.BedID = b.BedID
        AND a.DischargeDate IS NULL
    )
`

async function withReadSnapshot<T>(
  work: (client: PoolClient) => Promise<T>,
): Promise<T> {
  return withTransaction(async (client) => {
    await client.query(
      'SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY',
    )

    return work(client)
  })
}
export const admissionRepository = {
  async findAll(
    query: ListAdmissionsQuery,
  ): Promise<{ rows: Admission[]; total: number }> {
    return withReadSnapshot(async (client) => {
      const sort = sortColumns[query.sort]
      const order = query.order === 'asc' ? 'ASC' : 'DESC'

      const values = [
        query.patientId ?? null,
        query.doctorId ?? null,
        query.bedId ?? null,
        query.roomId ?? null,
        query.departmentId ?? null,
        query.status ?? null,
        query.search ?? null,
        query.from ?? null,
        query.to ?? null,
      ]

      const result = await client.query<Admission>(
        `SELECT ${columns}
         ${tables}
         ${filters}
         ORDER BY ${sort} ${order} NULLS LAST, a.AdmissionID ASC
         LIMIT $10 OFFSET $11`,
        [...values, query.limit, getOffset(query.page, query.limit)],
      )

      const count = await client.query<{ total: number }>(
        `SELECT COUNT(*)::int AS total ${tables} ${filters}`,
        values,
      )

      return {
        rows: result.rows,
        total: count.rows[0].total,
      }
    })
  },

  async findById(
    id: number,
    db: Pick<PoolClient, 'query'> = pool,
  ): Promise<Admission | null> {
    const result = await db.query<Admission>(
      `SELECT ${columns} ${tables}
       WHERE a.AdmissionID = $1`,
      [id],
    )

    return result.rows[0] ?? null
  },

  // Serialize updates, discharge and deletion of the same admission.
  async lock(
    client: PoolClient,
    id: number,
  ): Promise<boolean> {
    const result = await client.query(
      `SELECT AdmissionID FROM Admissions
       WHERE AdmissionID = $1
       FOR UPDATE`,
      [id],
    )

    return result.rows.length === 1
  },

  async findDoctor(
    client: PoolClient,
    doctorId: number,
  ): Promise<{ isActive: boolean } | null> {
    const result = await client.query<{ isActive: boolean }>(
      `SELECT IsActive AS "isActive"
       FROM Doctors
       WHERE DoctorID = $1
       FOR SHARE`,
      [doctorId],
    )

    return result.rows[0] ?? null
  },

  async create(
    client: PoolClient,
    input: CreateAdmissionInput,
  ): Promise<number> {
    // PostgreSQL unique indexes protect concurrent admissions.
    const result = await client.query<{ admissionId: number }>(
      `INSERT INTO Admissions
       (PatientID, BedID, DoctorID, Reason)
       VALUES ($1, $2, $3, $4)
       RETURNING AdmissionID AS "admissionId"`,
      [
        input.patientId,
        input.bedId,
        input.doctorId,
        input.reason,
      ],
    )

    return result.rows[0].admissionId
  },

  async update(
    client: PoolClient,
    id: number,
    changes: AdmissionChanges,
  ): Promise<void> {
    await client.query(
      `UPDATE Admissions
       SET BedID = $1, DoctorID = $2, Reason = $3
       WHERE AdmissionID = $4
         AND DischargeDate IS NULL`,
      [changes.bedId, changes.doctorId, changes.reason, id],
    )
  },

  async discharge(
    client: PoolClient,
    id: number,
  ): Promise<void> {
    await client.query(
      `UPDATE Admissions
       SET DischargeDate = clock_timestamp()::timestamp
       WHERE AdmissionID = $1
         AND DischargeDate IS NULL`,
      [id],
    )
  },

  async delete(
    client: PoolClient,
    id: number,
  ): Promise<void> {
    await client.query(
      'DELETE FROM Admissions WHERE AdmissionID = $1',
      [id],
    )
  },

  async findAvailableBeds(
    query: ListAvailableBedsQuery,
  ): Promise<{ rows: AvailableBed[]; total: number }> {
    return withReadSnapshot(async (client) => {
      const values = [
        query.roomId ?? null,
        query.departmentId ?? null,
      ]

      const bedTables = `
        FROM Beds b
        JOIN Rooms r ON r.RoomID = b.RoomID
      `

      const result = await client.query<AvailableBed>(
        `SELECT
           b.BedID AS "bedId",
           b.BedNumber AS "bedNumber",
           r.RoomID AS "roomId",
           r.RoomNumber AS "roomNumber",
           r.RoomType AS "roomType",
           r.Floor AS "floor",
           r.DepartmentID AS "departmentId"
         ${bedTables}
         ${availableBedFilters}
         ORDER BY r.Floor, r.RoomID, b.BedID
         LIMIT $3 OFFSET $4`,
        [...values, query.limit, getOffset(query.page, query.limit)],
      )

      const count = await client.query<{ total: number }>(
        `SELECT COUNT(*)::int AS total
         ${bedTables}
         ${availableBedFilters}`,
        values,
      )

      return {
        rows: result.rows,
        total: count.rows[0].total,
      }
    })
  },
}