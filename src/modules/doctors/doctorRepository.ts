// Doctors repository: all the SQL for the Doctors table, nothing else.
// Values always go in as $1, $2... never glued into the SQL text.

import { pool } from '../../db/database'
import type { CreateDoctorInput, ListDoctorsQuery } from './doctorSchema'

// The columns we send back, with the department's name from the Departments table
const columns = `
  doc.DoctorID AS "doctorId",
  doc.FullName AS "fullName",
  doc.Specialization AS "specialization",
  doc.Email AS "email",
  doc.ContactNumber AS "contactNumber",
  doc.ConsultationFee AS "consultationFee",
  doc.DepartmentID AS "departmentId",
  dep.DepartmentName AS "departmentName",
  doc.IsActive AS "isActive"
`

const tables = `
  FROM Doctors doc
  JOIN Departments dep ON dep.DepartmentID = doc.DepartmentID
`

// Each filter is either off (null) or on
const filters = `
  WHERE ($1::text IS NULL OR doc.FullName ILIKE '%' || $1 || '%')
    AND ($2::int IS NULL OR doc.DepartmentID = $2)
    AND ($3::text IS NULL OR lower(doc.Specialization) = lower($3))
    AND ($4::boolean IS NULL OR doc.IsActive = $4)
`

// The only columns we allow in ORDER BY
const sortColumns = {
  doctorId: 'doc.DoctorID',
  fullName: 'doc.FullName',
  consultationFee: 'doc.ConsultationFee',
}

export interface Doctor {
  doctorId: number
  fullName: string
  specialization: string
  email: string
  contactNumber: string
  consultationFee: number
  departmentId: number
  departmentName: string
  isActive: boolean
}

// What the update saves: every column a client can change
export interface DoctorChanges extends CreateDoctorInput {
  isActive: boolean
}

export const doctorRepository = {
  // One page of doctors, and how many match in total
  async findAll(query: ListDoctorsQuery): Promise<{ rows: Doctor[]; total: number }> {
    const sortColumn = sortColumns[query.sort]
    const direction = query.order === 'desc' ? 'DESC' : 'ASC'
    const offset = (query.page - 1) * query.limit
    const values = [
      query.search ?? null,
      query.departmentId ?? null,
      query.specialization ?? null,
      query.isActive ?? null,
    ]

    const result = await pool.query<Doctor>(
      `SELECT ${columns} ${tables}
       ${filters}
       ORDER BY ${sortColumn} ${direction}, doc.DoctorID
       LIMIT $5 OFFSET $6`,
      [...values, query.limit, offset],
    )

    const count = await pool.query<{ total: number }>(
      `SELECT COUNT(*)::int AS total ${tables} ${filters}`,
      values,
    )

    return { rows: result.rows, total: count.rows[0].total }
  },

  async findById(id: number): Promise<Doctor | null> {
    const result = await pool.query<Doctor>(
      `SELECT ${columns} ${tables} WHERE doc.DoctorID = $1`,
      [id],
    )
    return result.rows[0] ?? null
  },

  // Insert, then read it back with findById to get the department name too
  async create(doctor: CreateDoctorInput): Promise<Doctor> {
    const result = await pool.query<{ doctorId: number }>(
      `INSERT INTO Doctors (FullName, Specialization, Email, ContactNumber, ConsultationFee, DepartmentID)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING DoctorID AS "doctorId"`,
      [
        doctor.fullName,
        doctor.specialization,
        doctor.email,
        doctor.contactNumber,
        doctor.consultationFee,
        doctor.departmentId,
      ],
    )

    const created = await doctorRepository.findById(result.rows[0].doctorId)

    if (!created) {
      throw new Error('The new doctor could not be read back.')
    }

    return created
  },

  // Saves every column. The service already mixed the old values with the changes.
  async update(id: number, doctor: DoctorChanges): Promise<Doctor | null> {
    const result = await pool.query(
      `UPDATE Doctors
       SET FullName = $1, Specialization = $2, Email = $3, ContactNumber = $4,
           ConsultationFee = $5, DepartmentID = $6, IsActive = $7
       WHERE DoctorID = $8`,
      [
        doctor.fullName,
        doctor.specialization,
        doctor.email,
        doctor.contactNumber,
        doctor.consultationFee,
        doctor.departmentId,
        doctor.isActive,
        id,
      ],
    )

    if (result.rowCount !== 1) {
      return null
    }

    return doctorRepository.findById(id)
  },

  // true if a doctor was deleted, false if the id didn't exist
  async delete(id: number): Promise<boolean> {
    const result = await pool.query('DELETE FROM Doctors WHERE DoctorID = $1', [id])
    return result.rowCount === 1
  },
}