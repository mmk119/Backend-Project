// Patients repository: all the SQL for the Patients table, nothing else.
// Values always go in as $1, $2... never glued into the SQL text (that protects us from SQL injection).

import { pool } from '../../db/database'
import type { CreatePatientInput, ListPatientsQuery } from './patientSchema'

// The columns we send back. The names are in double quotes because
// Postgres turns FullName into fullname without them.
const columns = `
  PatientID AS "patientId",
  FullName AS "fullName",
  DOB AS "dob",
  Gender AS "gender",
  Address AS "address",
  ContactNumber AS "contactNumber",
  InsuranceProvider AS "insuranceProvider",
  InsurancePolicyNumber AS "insurancePolicyNumber",
  EmergencyContactName AS "emergencyContactName",
  EmergencyContactPhone AS "emergencyContactPhone",
  Allergies AS "allergies"
`

// The filters of the list. When a filter is not used, its value is null,
// and "$1 IS NULL OR ..." makes that line always true, so it filters nothing.
const filters = `
  WHERE ($1::text IS NULL OR FullName ILIKE '%' || $1 || '%')
    AND ($2::gender_type IS NULL OR Gender = $2)
`

// The only columns we allow in ORDER BY (a column name can't be a $1 value)
const sortColumns = {
  patientId: 'PatientID',
  fullName: 'FullName',
  dob: 'DOB',
}

export interface Patient {
  patientId: number
  fullName: string
  dob: string
  gender: 'Male' | 'Female'
  address: string | null
  contactNumber: string
  insuranceProvider: string | null
  insurancePolicyNumber: string | null
  emergencyContactName: string | null
  emergencyContactPhone: string | null
  allergies: string | null
}

export const patientRepository = {
  // One page of patients, and how many patients match in total
  async findAll(query: ListPatientsQuery): Promise<{ rows: Patient[]; total: number }> {
    const sortColumn = sortColumns[query.sort]
    const direction = query.order === 'desc' ? 'DESC' : 'ASC'
    const offset = (query.page - 1) * query.limit // page 2 with limit 5 skips the first 5

    const result = await pool.query<Patient>(
      `SELECT ${columns} FROM Patients
       ${filters}
       ORDER BY ${sortColumn} ${direction}, PatientID
       LIMIT $3 OFFSET $4`,
      [query.search ?? null, query.gender ?? null, query.limit, offset],
    )

    // COUNT(*)::int because Postgres returns the count as text otherwise
    const count = await pool.query<{ total: number }>(
      `SELECT COUNT(*)::int AS total FROM Patients ${filters}`,
      [query.search ?? null, query.gender ?? null],
    )

    return { rows: result.rows, total: count.rows[0].total }
  },

  async findById(id: number): Promise<Patient | null> {
    const result = await pool.query<Patient>(
      `SELECT ${columns} FROM Patients WHERE PatientID = $1`,
      [id],
    )
    return result.rows[0] ?? null
  },

  // RETURNING sends back the new row (with the new id) in the same query
  async create(patient: CreatePatientInput): Promise<Patient> {
    const result = await pool.query<Patient>(
      `INSERT INTO Patients (FullName, DOB, Gender, Address, ContactNumber, InsuranceProvider,
         InsurancePolicyNumber, EmergencyContactName, EmergencyContactPhone, Allergies)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING ${columns}`,
      [
        patient.fullName,
        patient.dob,
        patient.gender,
        patient.address ?? null, // ?? null = if the client didn't send it, save NULL
        patient.contactNumber,
        patient.insuranceProvider ?? null,
        patient.insurancePolicyNumber ?? null,
        patient.emergencyContactName ?? null,
        patient.emergencyContactPhone ?? null,
        patient.allergies ?? null,
      ],
    )
    return result.rows[0]
  },

  // Saves every column. The service already mixed the old values with the changes.
  async update(id: number, patient: CreatePatientInput): Promise<Patient | null> {
    const result = await pool.query<Patient>(
      `UPDATE Patients
       SET FullName = $1, DOB = $2, Gender = $3, Address = $4, ContactNumber = $5,
           InsuranceProvider = $6, InsurancePolicyNumber = $7, EmergencyContactName = $8,
           EmergencyContactPhone = $9, Allergies = $10
       WHERE PatientID = $11
       RETURNING ${columns}`,
      [
        patient.fullName,
        patient.dob,
        patient.gender,
        patient.address ?? null,
        patient.contactNumber,
        patient.insuranceProvider ?? null,
        patient.insurancePolicyNumber ?? null,
        patient.emergencyContactName ?? null,
        patient.emergencyContactPhone ?? null,
        patient.allergies ?? null,
        id,
      ],
    )
    return result.rows[0] ?? null
  },

  // true if a patient was deleted, false if the id didn't exist
  async delete(id: number): Promise<boolean> {
    const result = await pool.query('DELETE FROM Patients WHERE PatientID = $1', [id])
    return result.rowCount === 1
  },
}