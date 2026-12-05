// Appointments repository: all the SQL for the Appointments table, nothing else.
// Values always go in as $1, $2... never glued into the SQL text.

import { pool } from '../../db/database'
import type { AppointmentStatus, CreateAppointmentInput, ListAppointmentsQuery } from './appointmentSchema'

// The columns we send back, with the patient's and doctor's names from the JOINs.
// to_char shows the time like "2026-12-07T13:00", the same way the client sends it.
const columns = `
  a.AppointmentID AS "appointmentId",
  a.PatientID AS "patientId",
  p.FullName AS "patientName",
  a.DoctorID AS "doctorId",
  d.FullName AS "doctorName",
  to_char(a.AppointmentDateTime, 'YYYY-MM-DD"T"HH24:MI') AS "appointmentDateTime",
  a.Status AS "status",
  a.Reason AS "reason"
`

// a, p, d are short names for the 3 tables
const tables = `
  FROM Appointments a
  JOIN Patients p ON p.PatientID = a.PatientID
  JOIN Doctors d ON d.DoctorID = a.DoctorID
`

// The filters of the list. A filter that isn't used is null, and "$1 IS NULL OR ..." makes it always true.
// "to" counts its whole day, so we stop before midnight of the next day (date + 1).
const filters = `
  WHERE ($1::appointment_status IS NULL OR a.Status = $1)
    AND ($2::int IS NULL OR a.DoctorID = $2)
    AND ($3::int IS NULL OR a.PatientID = $3)
    AND ($4::date IS NULL OR a.AppointmentDateTime >= $4)
    AND ($5::date IS NULL OR a.AppointmentDateTime < $5::date + 1)
`

// The only columns we allow in ORDER BY (a column name can't be a $1 value)
const sortColumns = {
  appointmentDateTime: 'a.AppointmentDateTime',
  appointmentId: 'a.AppointmentID',
}

export interface Appointment {
  appointmentId: number
  patientId: number
  patientName: string
  doctorId: number
  doctorName: string
  appointmentDateTime: string
  status: AppointmentStatus
  reason: string | null
}

export const appointmentRepository = {
  // One page of appointments, and how many match in total
  async findAll(query: ListAppointmentsQuery): Promise<{ rows: Appointment[]; total: number }> {
    const sortColumn = sortColumns[query.sort]
    const direction = query.order === 'desc' ? 'DESC' : 'ASC'
    const offset = (query.page - 1) * query.limit
    const filterValues = [
      query.status ?? null,
      query.doctorId ?? null,
      query.patientId ?? null,
      query.from ?? null,
      query.to ?? null,
    ]

    const result = await pool.query<Appointment>(
      `SELECT ${columns} ${tables}
       ${filters}
       ORDER BY ${sortColumn} ${direction}, a.AppointmentID
       LIMIT $6 OFFSET $7`,
      [...filterValues, query.limit, offset],
    )

    const count = await pool.query<{ total: number }>(
      `SELECT COUNT(*)::int AS total FROM Appointments a ${filters}`,
      filterValues,
    )

    return { rows: result.rows, total: count.rows[0].total }
  },

  async findById(id: number): Promise<Appointment | null> {
    const result = await pool.query<Appointment>(
      `SELECT ${columns} ${tables} WHERE a.AppointmentID = $1`,
      [id],
    )
    return result.rows[0] ?? null
  },

  // Used by the service to check the doctor exists and still works here
  async findDoctor(doctorId: number): Promise<{ isActive: boolean } | null> {
    const result = await pool.query<{ isActive: boolean }>(
      'SELECT IsActive AS "isActive" FROM Doctors WHERE DoctorID = $1',
      [doctorId],
    )
    return result.rows[0] ?? null
  },

  // Does the doctor have a shift at this day and time?
  // to_char(..., 'FMDay') gives the day name, like "Monday".
  // The time must be from StartTime and before EndTime (in a 12:00 to 15:00 shift, 14:59 is ok, 15:00 is not).
  async doctorWorksAt(doctorId: number, dateTime: string): Promise<boolean> {
    const result = await pool.query(
      `SELECT ScheduleID FROM DoctorSchedules
       WHERE DoctorID = $1
         AND DayOfWeek::text = to_char($2::timestamp, 'FMDay')
         AND $2::timestamp::time >= StartTime
         AND $2::timestamp::time < EndTime`,
      [doctorId, dateTime],
    )
    return result.rows.length > 0
  },

  // Status isn't in the INSERT, so the database puts its default: 'Scheduled'.
  // We get the new id back, then load the full row with the names (like the instructor does).
  async create(appointment: CreateAppointmentInput): Promise<Appointment> {
    const result = await pool.query<{ appointmentId: number }>(
      `INSERT INTO Appointments (PatientID, DoctorID, AppointmentDateTime, Reason)
       VALUES ($1, $2, $3, $4)
       RETURNING AppointmentID AS "appointmentId"`,
      [
        appointment.patientId,
        appointment.doctorId,
        appointment.appointmentDateTime,
        appointment.reason ?? null,
      ],
    )

    const newAppointment = await appointmentRepository.findById(result.rows[0].appointmentId)

    if (!newAppointment) {
      throw new Error('Inserted appointment could not be retrieved.')
    }

    return newAppointment
  },

  // Saves every editable column. The service already mixed the old values with the changes.
  async update(id: number, appointment: Appointment): Promise<Appointment | null> {
    await pool.query(
      `UPDATE Appointments
       SET DoctorID = $1, AppointmentDateTime = $2, Status = $3, Reason = $4
       WHERE AppointmentID = $5`,
      [appointment.doctorId, appointment.appointmentDateTime, appointment.status, appointment.reason, id],
    )
    return appointmentRepository.findById(id)
  },

  // true if an appointment was deleted, false if the id didn't exist
  async delete(id: number): Promise<boolean> {
    const result = await pool.query('DELETE FROM Appointments WHERE AppointmentID = $1', [id])
    return result.rowCount === 1
  },
}