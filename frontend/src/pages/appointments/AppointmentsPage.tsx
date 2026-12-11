// Appointments: list, filters, book, edit, status and delete
import { useEffect, useState } from 'react'
import {
  APPOINTMENT_STATUSES,
  appointmentsApi,
  type Appointment,
  type AppointmentQuery,
} from '../../api/appointments'
import { errorMessage } from '../../api/client'
import { doctorsApi } from '../../api/doctors'
import { useAuth } from '../../auth/AuthContext'
import { Button } from '../../components/Button'
import { Can } from '../../components/Can'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { DataTable, type Column } from '../../components/DataTable'
import { DateFilter } from '../../components/DateFilter'
import { FilterBar } from '../../components/FilterBar'
import { formatDate, todayIso } from '../../components/format'
import { PageHeader } from '../../components/PageHeader'
import { Pagination } from '../../components/Pagination'
import { SelectFilter, type Option } from '../../components/SelectFilter'
import { Sheet } from '../../components/Sheet'
import { SidePanel } from '../../components/SidePanel'
import { useToast } from '../../components/Toast'
import { useListPage } from '../../components/useListPage'
import { AppointmentDetails } from './AppointmentDetails'
import { APPOINTMENT_FORM_ID, AppointmentForm, type FormMode } from './AppointmentForm'
import { AppointmentStatusBand } from './AppointmentStatusBand'
import { STATUS_LABELS } from './statusLabels'
import styles from './AppointmentsPage.module.css'

type PanelState = { mode: 'closed' } | { mode: 'book' } | { mode: 'open'; appointment: Appointment }

// with no dates in the URL, the list starts from today
function loadAppointments(query: AppointmentQuery) {
  return appointmentsApi.list(query.from || query.to ? query : { ...query, from: todayIso() })
}

const columns: Column<Appointment>[] = [
  {
    key: 'when',
    header: 'Date and time',
    render: (a) => (
      <>
        <span className={styles.date}>{formatDate(a.appointmentDateTime)}</span>{' '}
        <span className={styles.muted}>{a.appointmentDateTime.slice(11, 16)}</span>
      </>
    ),
  },
  { key: 'patient', header: 'Patient', render: (a) => a.patientName },
  { key: 'doctor', header: 'Doctor', render: (a) => a.doctorName },
  {
    key: 'reason',
    header: 'Reason',
    render: (a) => (a.reason ? <span className={styles.reason}>{a.reason}</span> : <span className={styles.muted}>None</span>),
  },
  { key: 'status', header: 'Status', render: (a) => <AppointmentStatusBand status={a.status} /> },
]

const STATUS_OPTIONS: Option[] = APPOINTMENT_STATUSES.map((value) => ({ value, label: STATUS_LABELS[value] }))

export default function AppointmentsPage() {
  const list = useListPage(loadAppointments)
  const { user, hasRole } = useAuth()
  const toast = useToast()

  const [panel, setPanel] = useState<PanelState>({ mode: 'closed' })
  const [saving, setSaving] = useState(false)
  const [toDelete, setToDelete] = useState<Appointment | null>(null)
  const [doctorOptions, setDoctorOptions] = useState<Option[]>([])

  const isDoctor = user?.role === 'Doctor'
  const canManage = hasRole('Admin', 'Receptionist')

  // doctors for the filter (a doctor only sees their own appointments, so no filter)
  useEffect(() => {
    if (isDoctor) return
    doctorsApi
      .list({ limit: 100, sort: 'fullName' })
      .then((page) => setDoctorOptions(page.data.map((d) => ({ value: String(d.doctorId), label: d.fullName }))))
      .catch(() => setDoctorOptions([]))
  }, [isDoctor])

  const open = panel.mode === 'open' ? panel.appointment : null
  const scheduled = open?.status === 'Scheduled'

  // what the open appointment allows for this role
  let formMode: FormMode | null = null
  if (panel.mode === 'book') formMode = 'book'
  else if (open && scheduled && canManage) formMode = 'edit'
  else if (open && scheduled && isDoctor) formMode = 'status'

  function closePanel() {
    setPanel({ mode: 'closed' })
  }

  function handleSaved() {
    toast.success(panel.mode === 'book' ? 'Appointment booked.' : 'Appointment updated.')
    closePanel()
    list.reload()
  }

  async function handleDelete() {
    if (!toDelete) return
    try {
      await appointmentsApi.remove(toDelete.appointmentId)
      toast.success('Appointment deleted.')
      closePanel()
      list.reload()
    } catch (error) {
      toast.error(errorMessage(error))
    }
    setToDelete(null)
  }

  let title = 'Book appointment'
  if (open) title = formMode === 'edit' ? 'Edit appointment' : 'Appointment'

  const filtered = Boolean(list.params.status || list.params.doctorId || list.params.from || list.params.to)

  return (
    <>
      <PageHeader
        title="Appointments"
        description={isDoctor ? 'Your appointments.' : undefined}
        actions={
          <Can roles={['Admin', 'Receptionist']}>
            <Button onClick={() => setPanel({ mode: 'book' })}>Book appointment</Button>
          </Can>
        }
      />

      <Sheet>
        <FilterBar>
          <DateFilter
            label="From"
            value={list.params.from ?? (list.params.to ? '' : todayIso())}
            onChange={(from) => list.setParams({ from })}
          />
          <DateFilter label="To" value={list.params.to ?? ''} onChange={(to) => list.setParams({ to })} />
          <SelectFilter
            label="Status"
            value={list.params.status ?? ''}
            options={STATUS_OPTIONS}
            onChange={(status) => list.setParams({ status })}
          />
          {!isDoctor && (
            <SelectFilter
              label="Doctor"
              allLabel="All doctors"
              value={list.params.doctorId ?? ''}
              options={doctorOptions}
              onChange={(doctorId) => list.setParams({ doctorId })}
            />
          )}
        </FilterBar>

        <DataTable
          caption="Appointments"
          columns={columns}
          rows={list.rows}
          rowKey={(a) => a.appointmentId}
          loading={list.loading}
          error={list.error}
          empty={filtered ? 'No appointments match these filters.' : 'No upcoming appointments.'}
          onRowClick={(appointment) => setPanel({ mode: 'open', appointment })}
        />

        <Pagination pagination={list.pagination} onPage={(page) => list.setParams({ page })} noun="appointment" />
      </Sheet>

      <SidePanel
        open={panel.mode !== 'closed'}
        title={title}
        onClose={closePanel}
        footer={
          <>
            {open && (
              <Can roles={['Admin']}>
                <Button variant="danger" className={styles.deleteButton} onClick={() => setToDelete(open)}>
                  Delete
                </Button>
              </Can>
            )}
            <Button variant="quiet" onClick={closePanel}>
              {formMode ? 'Cancel' : 'Close'}
            </Button>
            {formMode && (
              <Button type="submit" form={APPOINTMENT_FORM_ID} disabled={saving}>
                {saving ? 'Saving...' : formMode === 'book' ? 'Book appointment' : 'Save changes'}
              </Button>
            )}
          </>
        }
      >
        {formMode ? (
          <AppointmentForm
            key={open?.appointmentId ?? 'new'}
            mode={formMode}
            appointment={open}
            onSaved={handleSaved}
            onSavingChange={setSaving}
          />
        ) : (
          open && (
            <>
              <AppointmentDetails appointment={open} />
              {!scheduled && <p className={styles.note}>This appointment is finished, so it can't be changed.</p>}
            </>
          )
        )}
      </SidePanel>

      <ConfirmDialog
        open={toDelete !== null}
        title="Delete this appointment?"
        message={toDelete ? `${toDelete.patientName} with ${toDelete.doctorName}, ${formatDate(toDelete.appointmentDateTime)}. This can't be undone.` : undefined}
        confirmLabel="Delete appointment"
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  )
}
