import type { AppointmentStatus } from '../../api/appointments'

export const STATUS_LABELS: Record<AppointmentStatus, string> = {
  Scheduled: 'Scheduled',
  Completed: 'Completed',
  Cancelled: 'Cancelled',
  NoShow: 'No show',
}
