// Medical records: list, filters, write, edit and delete
import { useEffect, useState } from 'react'
import { errorMessage } from '../../api/client'
import { doctorsApi } from '../../api/doctors'
import { medicalRecordsApi, type MedicalRecord } from '../../api/medicalRecords'
import { useAuth } from '../../auth/AuthContext'
import { Button } from '../../components/Button'
import { Can } from '../../components/Can'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { DataTable, type Column } from '../../components/DataTable'
import { DateFilter } from '../../components/DateFilter'
import { FilterBar } from '../../components/FilterBar'
import { formatDate, formatDateTime } from '../../components/format'
import { PageHeader } from '../../components/PageHeader'
import { Pagination } from '../../components/Pagination'
import { SearchInput } from '../../components/SearchInput'
import { SelectFilter, type Option } from '../../components/SelectFilter'
import { Sheet } from '../../components/Sheet'
import { SidePanel } from '../../components/SidePanel'
import { useToast } from '../../components/Toast'
import { useListPage } from '../../components/useListPage'
import { RecordDetails } from './RecordDetails'
import { RECORD_FORM_ID, RecordForm } from './RecordForm'
import { RecordPrescriptions } from './RecordPrescriptions'
import styles from './MedicalRecordsPage.module.css'

type PanelState = { mode: 'closed' } | { mode: 'write' } | { mode: 'open'; record: MedicalRecord }

const columns: Column<MedicalRecord>[] = [
  { key: 'visit', header: 'Visit', render: (r) => formatDateTime(r.appointmentDateTime) },
  { key: 'patient', header: 'Patient', render: (r) => r.patientName },
  { key: 'doctor', header: 'Doctor', render: (r) => r.doctorName },
  { key: 'diagnosis', header: 'Diagnosis', render: (r) => <span className={styles.diagnosis}>{r.diagnosis}</span> },
  { key: 'written', header: 'Written', render: (r) => <span className={styles.muted}>{formatDate(r.dateRecorded)}</span> },
]

export default function MedicalRecordsPage() {
  const list = useListPage(medicalRecordsApi.list)
  const { user, hasRole } = useAuth()
  const toast = useToast()

  const [panel, setPanel] = useState<PanelState>({ mode: 'closed' })
  const [saving, setSaving] = useState(false)
  const [toDelete, setToDelete] = useState<MedicalRecord | null>(null)
  const [doctorOptions, setDoctorOptions] = useState<Option[]>([])

  const isDoctor = user?.role === 'Doctor'
  // a doctor only sees their own records, so every record they open is theirs
  const canWrite = hasRole('Admin', 'Doctor')

  useEffect(() => {
    if (isDoctor) return
    doctorsApi
      .list({ limit: 100, sort: 'fullName' })
      .then((page) => setDoctorOptions(page.data.map((d) => ({ value: String(d.doctorId), label: d.fullName }))))
      .catch(() => setDoctorOptions([]))
  }, [isDoctor])

  const open = panel.mode === 'open' ? panel.record : null
  const showForm = panel.mode === 'write' || (open !== null && canWrite)

  function closePanel() {
    setPanel({ mode: 'closed' })
  }

  function handleSaved() {
    toast.success(panel.mode === 'write' ? 'Medical record saved.' : 'Medical record updated.')
    closePanel()
    list.reload()
  }

  async function handleDelete() {
    if (!toDelete) return
    try {
      await medicalRecordsApi.remove(toDelete.recordId)
      toast.success('Medical record deleted.')
      closePanel()
      list.reload()
    } catch (error) {
      // a record with prescriptions can't be deleted (409)
      toast.error(errorMessage(error))
    }
    setToDelete(null)
  }

  let title = 'Write record'
  if (open) title = canWrite ? 'Edit record' : 'Medical record'

  const filtered = Boolean(list.params.search || list.params.doctorId || list.params.from || list.params.to)

  return (
    <>
      <PageHeader
        title="Medical records"
        description={isDoctor ? 'The records of your visits.' : undefined}
        actions={
          <Can roles={['Admin', 'Doctor']}>
            <Button onClick={() => setPanel({ mode: 'write' })}>Write record</Button>
          </Can>
        }
      />

      <Sheet>
        <FilterBar>
          <SearchInput
            label="Search by diagnosis"
            value={list.params.search ?? ''}
            onChange={(search) => list.setParams({ search })}
          />
          <DateFilter label="From" value={list.params.from ?? ''} onChange={(from) => list.setParams({ from })} />
          <DateFilter label="To" value={list.params.to ?? ''} onChange={(to) => list.setParams({ to })} />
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
          caption="Medical records"
          columns={columns}
          rows={list.rows}
          rowKey={(r) => r.recordId}
          loading={list.loading}
          error={list.error}
          empty={filtered ? 'No records match these filters.' : 'No medical records yet.'}
          onRowClick={(record) => setPanel({ mode: 'open', record })}
        />

        <Pagination pagination={list.pagination} onPage={(page) => list.setParams({ page })} noun="record" />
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
              {showForm ? 'Cancel' : 'Close'}
            </Button>
            {showForm && (
              <Button type="submit" form={RECORD_FORM_ID} disabled={saving}>
                {saving ? 'Saving...' : open ? 'Save changes' : 'Save record'}
              </Button>
            )}
          </>
        }
      >
        {showForm ? (
          <RecordForm key={open?.recordId ?? 'new'} record={open} onSaved={handleSaved} onSavingChange={setSaving} />
        ) : (
          open && <RecordDetails record={open} />
        )}
        {open && <RecordPrescriptions recordId={open.recordId} />}
      </SidePanel>

      <ConfirmDialog
        open={toDelete !== null}
        title="Delete this medical record?"
        message={toDelete ? `${toDelete.patientName}, ${toDelete.diagnosis}. This can't be undone.` : undefined}
        confirmLabel="Delete record"
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  )
}
