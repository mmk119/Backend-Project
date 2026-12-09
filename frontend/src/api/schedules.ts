// Doctor schedules API
import { crudApi } from './client'

export type DayOfWeek =
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday'
  | 'Sunday'

export interface Schedule {
  scheduleId: number
  doctorId: number
  doctorName: string
  dayOfWeek: DayOfWeek
  startTime: string
  endTime: string
}

export const schedulesApi = crudApi<Schedule>('/doctor-schedules')
