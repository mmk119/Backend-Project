// Departments repository: all the SQL for the Departments table, nothing else.
// Values always go in as $1, $2... never glued into the SQL text.

import { pool } from '../../db/database'
import type { CreateDepartmentInput, ListDepartmentsQuery } from './departmentSchema'

// The columns we send back, with the head doctor's name from the Doctors table
const columns = `
  dep.DepartmentID AS "departmentId",
  dep.DepartmentName AS "departmentName",
  dep.Location AS "location",
  dep.HeadDoctorID AS "headDoctorId",
  head.FullName AS "headDoctorName"
`

// LEFT JOIN (not JOIN) so a department with no head still shows up, with headDoctorName null
const tables = `
  FROM Departments dep
  LEFT JOIN Doctors head ON head.DoctorID = dep.HeadDoctorID
`

// When the search isn't used, $1 is null and this line filters nothing
const filters = `
  WHERE ($1::text IS NULL OR dep.DepartmentName ILIKE '%' || $1 || '%')
`

// The only columns we allow in ORDER BY
const sortColumns = {
  departmentId: 'dep.DepartmentID',
  departmentName: 'dep.DepartmentName',
}

export interface Department {
  departmentId: number
  departmentName: string
  location: string
  headDoctorId: number | null
  headDoctorName: string | null
}

// What the update saves: the 3 columns a client can change
export interface DepartmentChanges {
  departmentName: string
  location: string
  headDoctorId: number | null
}

export const departmentRepository = {
  // One page of departments, and how many match in total
  async findAll(query: ListDepartmentsQuery): Promise<{ rows: Department[]; total: number }> {
    const sortColumn = sortColumns[query.sort]
    const direction = query.order === 'desc' ? 'DESC' : 'ASC'
    const offset = (query.page - 1) * query.limit

    const result = await pool.query<Department>(
      `SELECT ${columns} ${tables}
       ${filters}
       ORDER BY ${sortColumn} ${direction}, dep.DepartmentID
       LIMIT $2 OFFSET $3`,
      [query.search ?? null, query.limit, offset],
    )

    const count = await pool.query<{ total: number }>(
      `SELECT COUNT(*)::int AS total ${tables} ${filters}`,
      [query.search ?? null],
    )

    return { rows: result.rows, total: count.rows[0].total }
  },

  async findById(id: number): Promise<Department | null> {
    const result = await pool.query<Department>(
      `SELECT ${columns} ${tables} WHERE dep.DepartmentID = $1`,
      [id],
    )
    return result.rows[0] ?? null
  },

  // We insert, then read it back with findById so the answer has the same shape as everywhere else
  async create(department: CreateDepartmentInput): Promise<Department> {
    const result = await pool.query<{ departmentId: number }>(
      `INSERT INTO Departments (DepartmentName, Location)
       VALUES ($1, $2)
       RETURNING DepartmentID AS "departmentId"`,
      [department.departmentName, department.location],
    )

    const created = await departmentRepository.findById(result.rows[0].departmentId)

    if (!created) {
      throw new Error('The new department could not be read back.')
    }

    return created
  },

  // Saves every column. The service already mixed the old values with the changes.
  async update(id: number, department: DepartmentChanges): Promise<Department | null> {
    const result = await pool.query(
      `UPDATE Departments
       SET DepartmentName = $1, Location = $2, HeadDoctorID = $3
       WHERE DepartmentID = $4`,
      [department.departmentName, department.location, department.headDoctorId, id],
    )

    if (result.rowCount !== 1) {
      return null
    }

    return departmentRepository.findById(id)
  },

  // true if a department was deleted, false if the id didn't exist
  async delete(id: number): Promise<boolean> {
    const result = await pool.query('DELETE FROM Departments WHERE DepartmentID = $1', [id])
    return result.rowCount === 1
  },
}