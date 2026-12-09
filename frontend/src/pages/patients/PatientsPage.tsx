// Patients: list, search, add, edit and delete
import { useState } from 'react'
import { errorMessage } from '../../api/client'
import { patientsApi, type Patient } from '../../api/patients'
import { useAuth } from '../../auth/AuthContext'
import { Button } from '../../components/Button'
import { Can } from '../../components/Can'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { DataTable, type Column } from '../../components/DataTable'
import { FilterBar } from '../../components/FilterBar'
import { ageFrom, formatDate } from '../../components/format'
import { PageHeader } from '../../components/PageHeader'
import { Pagination } from '../../components/Pagination'
import { SearchInput } from '../../components/SearchInput'
import { SelectFilter } from '../../components/SelectFilter'
import { Sheet } from '../../components/Sheet'
import { SidePanel } from '../../components/SidePanel'
import { useToast } from '../../components/Toast'
import { useListPage } from '../../components/useListPage'
import { PATIENT_FORM_ID, PatientForm } from './PatientForm'
import styles from './PatientsPage.module.css'

// closed, adding a new patient, or one patient open
type PanelState = { mode: 'closed' } | { mode: 'add' } | { mode: 'edit'; patient: Patient }

const columns: Column<Patient>[] = [
  { key: 'name', header: 'Name', render: (p) => <span className={styles.name}>{p.fullName}</span> },
  {
    key: 'dob',
    header: 'Birth date',
    render: (p) => (
      <>
        {formatDate(p.dob)} <span className={styles.muted}>({ageFrom(p.dob)})</span>
      </>
    ),
  },
  { key: 'gender', header: 'Gender', render: (p) => p.gender },
  { key: 'phone', header: 'Phone', render: (p) => p.contactNumber },
  {
    key: 'insurance',
    header: 'Insurance',
    render: (p) => p.insuranceProvider ?? <span className={styles.muted}>None</span>,
  },
]

export default function PatientsPage() {
  const list = useListPage(patientsApi.list)
  const { hasRole } = useAuth()
  const toast = useToast()

  const [panel, setPanel] = useState<PanelState>({ mode: 'closed' })
  const [saving, setSaving] = useState(false)
  const [toDelete, setToDelete] = useState<Patient | null>(null)

  const canEdit = hasRole('Admin', 'Receptionist')
  const editing = panel.mode === 'edit' ? panel.patient : null
  const filtered = Boolean(list.params.search || list.params.gender)

  function closePanel() {
    setPanel({ mode: 'closed' })
  }

  function handleSaved() {
    toast.success(panel.mode === 'add' ? 'Patient added.' : 'Patient updated.')
    closePanel()
    list.reload()
  }

  async function handleDelete() {
    if (!toDelete) return

    try {
      await patientsApi.remove(toDelete.patientId)
      toast.success('Patient deleted.')
      setToDelete(null)
      closePanel()
      list.reload()
    } catch (error) {
      // a patient with appointments or admissions can't be deleted (409)
      toast.error(errorMessage(error))
      setToDelete(null)
    }
  }

  let panelTitle = 'Add patient'
  if (editing) panelTitle = canEdit ? 'Edit patient' : editing.fullName

  return (
    <>
      <PageHeader
        title="Patients"
        actions={
          <Can roles={['Admin', 'Receptionist']}>
            <Button onClick={() => setPanel({ mode: 'add' })}>Add patient</Button>
          </Can>
        }
      />

      <Sheet>
        <FilterBar>
          <SearchInput
            label="Search by name"
            value={list.params.search ?? ''}
            onChange={(search) => list.setParams({ search })}
          />
          <SelectFilter
            label="Gender"
            value={list.params.gender ?? ''}
            options={[
              { value: 'Female', label: 'Female' },
              { value: 'Male', label: 'Male' },
            ]}
            onChange={(gender) => list.setParams({ gender })}
          />
          <SelectFilter
            label="Sort by"
            allLabel="Date added"
            value={list.params.sort ?? ''}
            options={[
              { value: 'fullName', label: 'Name' },
              { value: 'dob', label: 'Birth date' },
            ]}
            onChange={(sort) => list.setParams({ sort })}
          />
        </FilterBar>

        <DataTable
          caption="Patients"
          columns={columns}
          rows={list.rows}
          rowKey={(p) => p.patientId}
          loading={list.loading}
          error={list.error}
          empty={filtered ? 'No patients match these filters.' : 'No patients yet. Add the first one.'}
          onRowClick={(patient) => setPanel({ mode: 'edit', patient })}
        />

        <Pagination
          pagination={list.pagination}
          onPage={(page) => list.setParams({ page })}
          noun="patient"
        />
      </Sheet>

      <SidePanel
        open={panel.mode !== 'closed'}
        title={panelTitle}
        onClose={closePanel}
        footer={
          <>
            {editing && (
              <Can roles={['Admin']}>
                <Button variant="danger" className={styles.deleteButton} onClick={() => setToDelete(editing)}>
                  Delete patient
                </Button>
              </Can>
            )}
            <Button variant="quiet" onClick={closePanel}>
              {canEdit ? 'Cancel' : 'Close'}
            </Button>
            {canEdit && (
              <Button type="submit" form={PATIENT_FORM_ID} disabled={saving}>
                {saving ? 'Saving...' : editing ? 'Save changes' : 'Add patient'}
              </Button>
            )}
          </>
        }
      >
        {panel.mode !== 'closed' && (
          <PatientForm
            // a new key gives a fresh form for each patient
            key={editing?.patientId ?? 'new'}
            patient={editing}
            readOnly={!canEdit}
            onSaved={handleSaved}
            onSavingChange={setSaving}
          />
        )}
      </SidePanel>

      <ConfirmDialog
        open={toDelete !== null}
        title={`Delete ${toDelete?.fullName}?`}
        message="This can't be undone."
        confirmLabel="Delete patient"
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  )
}
