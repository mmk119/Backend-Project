// Prescriptions repository: all the SQL for the Prescriptions table, nothing else.
// The owner (the doctor) is 3 steps away: prescription -> record -> appointment -> doctor.

import { pool } from '../../db/database'
import type { CreatePrescriptionInput, ListPrescriptionsQuery } from './prescriptionSchema'

const columns = `
  pr.PrescriptionID AS "prescriptionId",
  pr.RecordID AS "recordId",
  pr.ItemID AS "itemId",
  i.ItemName AS "medicineName",
  pr.Dosage AS "dosage",
  pr.Frequency AS "frequency",
  pr.DurationDays AS "durationDays",
  pr.Instructions AS "instructions",
  a.PatientID AS "patientId",
  p.FullName AS "patientName",
  a.DoctorID AS "doctorId",
  d.FullName AS "doctorName"
`

const tables = `
  FROM Prescriptions pr
  JOIN Inventory i ON i.ItemID = pr.ItemID
  JOIN MedicalRecords m ON m.RecordID = pr.RecordID
  JOIN Appointments a ON a.AppointmentID = m.AppointmentID
  JOIN Patients p ON p.PatientID = a.PatientID
  JOIN Doctors d ON d.DoctorID = a.DoctorID
`

const filters = `
  WHERE ($1::int IS NULL OR pr.RecordID = $1)
    AND ($2::int IS NULL OR pr.ItemID = $2)
    AND ($3::int IS NULL OR a.DoctorID = $3)
`

export interface Prescription {
  prescriptionId: number
  recordId: number
  itemId: number
  medicineName: string
  dosage: string
  frequency: string
  durationDays: number
  instructions: string | null
  patientId: number
  patientName: string
  doctorId: number
  doctorName: string
}

// What the update saves: the columns a client can change
export interface PrescriptionChanges {
  itemId: number
  dosage: string
  frequency: string
  durationDays: number
  instructions?: string | null
}

export const prescriptionRepository = {
  async findAll(query: ListPrescriptionsQuery): Promise<{ rows: Prescription[]; total: number }> {
    const direction = query.order === 'desc' ? 'DESC' : 'ASC'
    const offset = (query.page - 1) * query.limit
    const values = [query.recordId ?? null, query.itemId ?? null, query.doctorId ?? null]

    const result = await pool.query<Prescription>(
      `SELECT ${columns} ${tables}
       ${filters}
       ORDER BY pr.PrescriptionID ${direction}
       LIMIT $4 OFFSET $5`,
      [...values, query.limit, offset],
    )

    const count = await pool.query<{ total: number }>(
      `SELECT COUNT(*)::int AS total ${tables} ${filters}`,
      values,
    )

    return { rows: result.rows, total: count.rows[0].total }
  },

  async findById(id: number): Promise<Prescription | null> {
    const result = await pool.query<Prescription>(
      `SELECT ${columns} ${tables} WHERE pr.PrescriptionID = $1`,
      [id],
    )
    return result.rows[0] ?? null
  },

  // Before prescribing we need to know whose record it is
  async findRecordDoctor(recordId: number): Promise<{ doctorId: number } | null> {
    const result = await pool.query<{ doctorId: number }>(
      `SELECT a.DoctorID AS "doctorId"
       FROM MedicalRecords m
       JOIN Appointments a ON a.AppointmentID = m.AppointmentID
       WHERE m.RecordID = $1`,
      [recordId],
    )
    return result.rows[0] ?? null
  },

  // "Only medicines" and "not twice in the same visit" are refused by the database, not here
  async create(prescription: CreatePrescriptionInput): Promise<Prescription> {
    const result = await pool.query<{ prescriptionId: number }>(
      `INSERT INTO Prescriptions (RecordID, ItemID, Dosage, Frequency, DurationDays, Instructions)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING PrescriptionID AS "prescriptionId"`,
      [
        prescription.recordId,
        prescription.itemId,
        prescription.dosage,
        prescription.frequency,
        prescription.durationDays,
        prescription.instructions ?? null,
      ],
    )

    const created = await prescriptionRepository.findById(result.rows[0].prescriptionId)

    if (!created) {
      throw new Error('The new prescription could not be read back.')
    }

    return created
  },

  async update(id: number, prescription: PrescriptionChanges): Promise<Prescription | null> {
    const result = await pool.query(
      `UPDATE Prescriptions
       SET ItemID = $1, Dosage = $2, Frequency = $3, DurationDays = $4, Instructions = $5
       WHERE PrescriptionID = $6`,
      [
        prescription.itemId,
        prescription.dosage,
        prescription.frequency,
        prescription.durationDays,
        prescription.instructions ?? null,
        id,
      ],
    )

    if (result.rowCount !== 1) {
      return null
    }

    return prescriptionRepository.findById(id)
  },

  async delete(id: number): Promise<boolean> {
    const result = await pool.query('DELETE FROM Prescriptions WHERE PrescriptionID = $1', [id])
    return result.rowCount === 1
  },
}