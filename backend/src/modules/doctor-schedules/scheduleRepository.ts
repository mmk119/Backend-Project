// Doctor schedules repository: all the SQL for the DoctorSchedules table, nothing else.

import { pool } from '../../db/database'
import type { CreateScheduleInput, DayOfWeek, ListSchedulesQuery } from './scheduleSchema'

// to_char(..., 'HH24:MI') sends "12:00" instead of "12:00:00",
// so what comes out looks exactly like what the client sends in
const columns = `
  s.ScheduleID AS "scheduleId",
  s.DoctorID AS "doctorId",
  doc.FullName AS "doctorName",
  s.DayOfWeek AS "dayOfWeek",
  to_char(s.StartTime, 'HH24:MI') AS "startTime",
  to_char(s.EndTime, 'HH24:MI') AS "endTime"
`

const tables = `
  FROM DoctorSchedules s
  JOIN Doctors doc ON doc.DoctorID = s.DoctorID
`

const filters = `
  WHERE ($1::int IS NULL OR s.DoctorID = $1)
    AND ($2::week_day IS NULL OR s.DayOfWeek = $2)
`

export interface Schedule {
  scheduleId: number
  doctorId: number
  doctorName: string
  dayOfWeek: DayOfWeek
  startTime: string
  endTime: string
}

export const scheduleRepository = {
  // Sorted by doctor, then day (PostgreSQL sorts the ENUM Monday first), then start time
  async findAll(query: ListSchedulesQuery): Promise<{ rows: Schedule[]; total: number }> {
    const offset = (query.page - 1) * query.limit
    const values = [query.doctorId ?? null, query.dayOfWeek ?? null]

    const result = await pool.query<Schedule>(
      `SELECT ${columns} ${tables}
       ${filters}
       ORDER BY s.DoctorID, s.DayOfWeek, s.StartTime
       LIMIT $3 OFFSET $4`,
      [...values, query.limit, offset],
    )

    const count = await pool.query<{ total: number }>(
      `SELECT COUNT(*)::int AS total ${tables} ${filters}`,
      values,
    )

    return { rows: result.rows, total: count.rows[0].total }
  },

  async findById(id: number): Promise<Schedule | null> {
    const result = await pool.query<Schedule>(
      `SELECT ${columns} ${tables} WHERE s.ScheduleID = $1`,
      [id],
    )
    return result.rows[0] ?? null
  },

  // Overlapping shifts are refused by the database (the EXCLUDE constraint), not here
  async create(shift: CreateScheduleInput): Promise<Schedule> {
    const result = await pool.query<{ scheduleId: number }>(
      `INSERT INTO DoctorSchedules (DoctorID, DayOfWeek, StartTime, EndTime)
       VALUES ($1, $2, $3, $4)
       RETURNING ScheduleID AS "scheduleId"`,
      [shift.doctorId, shift.dayOfWeek, shift.startTime, shift.endTime],
    )

    const created = await scheduleRepository.findById(result.rows[0].scheduleId)

    if (!created) {
      throw new Error('The new schedule could not be read back.')
    }

    return created
  },

  async update(id: number, shift: CreateScheduleInput): Promise<Schedule | null> {
    const result = await pool.query(
      `UPDATE DoctorSchedules
       SET DoctorID = $1, DayOfWeek = $2, StartTime = $3, EndTime = $4
       WHERE ScheduleID = $5`,
      [shift.doctorId, shift.dayOfWeek, shift.startTime, shift.endTime, id],
    )

    if (result.rowCount !== 1) {
      return null
    }

    return scheduleRepository.findById(id)
  },

  async delete(id: number): Promise<boolean> {
    const result = await pool.query('DELETE FROM DoctorSchedules WHERE ScheduleID = $1', [id])
    return result.rowCount === 1
  },
}