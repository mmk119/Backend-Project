// Medical records repository: all the SQL for the MedicalRecords table, nothing else.
// A record doesn't store the patient or the doctor: it gets them through its appointment.

import { pool } from '../../db/database'
import type { CreateRecordInput, ListRecordsQuery } from './medicalRecordSchema'

const columns = `
  m.RecordID AS "recordId",
  m.AppointmentID AS "appointmentId",
  a.PatientID AS "patientId",
  p.FullName AS "patientName",
  a.DoctorID AS "doctorId",
  d.FullName AS "doctorName",
  to_char(a.AppointmentDateTime, 'YYYY-MM-DD"T"HH24:MI') AS "appointmentDateTime",
  m.Diagnosis AS "diagnosis",
  m.Treatment AS "treatment",
  m.Notes AS "notes",
  to_char(m.DateRecorded, 'YYYY-MM-DD"T"HH24:MI') AS "dateRecorded"
`

// MedicalRecords -> Appointments -> Patients and Doctors
const tables = `
  FROM MedicalRecords m
  JOIN Appointments a ON a.AppointmentID = m.AppointmentID
  JOIN Patients p ON p.PatientID = a.PatientID
  JOIN Doctors d ON d.DoctorID = a.DoctorID
`

// "to" includes the whole day, so we compare with the next day at midnight
const filters = `
  WHERE ($1::text IS NULL OR m.Diagnosis ILIKE '%' || $1 || '%')
    AND ($2::int IS NULL OR a.PatientID = $2)
    AND ($3::int IS NULL OR a.DoctorID = $3)
    AND ($4::date IS NULL OR m.DateRecorded >= $4)
    AND ($5::date IS NULL OR m.DateRecorded < $5::date + 1)
`

const sortColumns = {
  dateRecorded: 'm.DateRecorded',
  recordId: 'm.RecordID',
}

export interface MedicalRecord {
  recordId: number
  appointmentId: number
  patientId: number
  patientName: string
  doctorId: number
  doctorName: string
  appointmentDateTime: string
  diagnosis: string
  treatment: string | null
  notes: string | null
  dateRecorded: string
}

// What the update saves: the 3 columns the doctor can change
export interface RecordChanges {
  diagnosis: string
  treatment?: string | null
  notes?: string | null
}

export const medicalRecordRepository = {
  async findAll(query: ListRecordsQuery): Promise<{ rows: MedicalRecord[]; total: number }> {
    const sortColumn = sortColumns[query.sort]
    const direction = query.order === 'desc' ? 'DESC' : 'ASC'
    const offset = (query.page - 1) * query.limit
    const values = [
      query.search ?? null,
      query.patientId ?? null,
      query.doctorId ?? null,
      query.from ?? null,
      query.to ?? null,
    ]

    const result = await pool.query<MedicalRecord>(
      `SELECT ${columns} ${tables}
       ${filters}
       ORDER BY ${sortColumn} ${direction}, m.RecordID
       LIMIT $6 OFFSET $7`,
      [...values, query.limit, offset],
    )

    const count = await pool.query<{ total: number }>(
      `SELECT COUNT(*)::int AS total ${tables} ${filters}`,
      values,
    )

    return { rows: result.rows, total: count.rows[0].total }
  },

  async findById(id: number): Promise<MedicalRecord | null> {
    const result = await pool.query<MedicalRecord>(
      `SELECT ${columns} ${tables} WHERE m.RecordID = $1`,
      [id],
    )
    return result.rows[0] ?? null
  },

  // Before creating a record we need to know whose appointment it is, and if it's finished
  async findAppointment(appointmentId: number): Promise<{ doctorId: number; status: string } | null> {
    const result = await pool.query<{ doctorId: number; status: string }>(
      `SELECT DoctorID AS "doctorId", Status AS "status"
       FROM Appointments
       WHERE AppointmentID = $1`,
      [appointmentId],
    )
    return result.rows[0] ?? null
  },

  // A second record for the same appointment is refused by the database (UNIQUE), not here
  async create(record: CreateRecordInput): Promise<MedicalRecord> {
    const result = await pool.query<{ recordId: number }>(
      `INSERT INTO MedicalRecords (AppointmentID, Diagnosis, Treatment, Notes)
       VALUES ($1, $2, $3, $4)
       RETURNING RecordID AS "recordId"`,
      [record.appointmentId, record.diagnosis, record.treatment ?? null, record.notes ?? null],
    )

    const created = await medicalRecordRepository.findById(result.rows[0].recordId)

    if (!created) {
      throw new Error('The new medical record could not be read back.')
    }

    return created
  },

  async update(id: number, record: RecordChanges): Promise<MedicalRecord | null> {
    const result = await pool.query(
      `UPDATE MedicalRecords
       SET Diagnosis = $1, Treatment = $2, Notes = $3
       WHERE RecordID = $4`,
      [record.diagnosis, record.treatment ?? null, record.notes ?? null, id],
    )

    if (result.rowCount !== 1) {
      return null
    }

    return medicalRecordRepository.findById(id)
  },

  // Careful: the record's prescriptions are deleted with it (ON DELETE CASCADE)
  async delete(id: number): Promise<boolean> {
    const result = await pool.query('DELETE FROM MedicalRecords WHERE RecordID = $1', [id])
    return result.rowCount === 1
  },
}