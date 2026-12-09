// Status chip with the same colors everywhere
import type { AppointmentStatus } from '../../api/appointments'
import { Band, type BandTone } from '../../components/Band'
import { STATUS_LABELS } from './statusLabels'

const TONES: Record<AppointmentStatus, BandTone> = {
  Scheduled: 'amber',
  Completed: 'blue',
  Cancelled: 'grey',
  NoShow: 'red',
}

export function AppointmentStatusBand({ status }: { status: AppointmentStatus }) {
  return <Band tone={TONES[status]}>{STATUS_LABELS[status]}</Band>
}
