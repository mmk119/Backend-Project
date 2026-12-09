// All the pages and the roles that can open them
import { Navigate, Route, Routes } from 'react-router'
import { RequireRole } from '../auth/RequireRole'
import AdmissionsPage from '../pages/admissions/AdmissionsPage'
import AppointmentsPage from '../pages/appointments/AppointmentsPage'
import DashboardPage from '../pages/dashboard/DashboardPage'
import DepartmentsPage from '../pages/departments/DepartmentsPage'
import DoctorsPage from '../pages/doctors/DoctorsPage'
import InventoryPage from '../pages/inventory/InventoryPage'
import LoginPage from '../pages/login/LoginPage'
import MedicalRecordsPage from '../pages/medical-records/MedicalRecordsPage'
import PatientsPage from '../pages/patients/PatientsPage'
import PrescriptionsPage from '../pages/prescriptions/PrescriptionsPage'
import SchedulesPage from '../pages/schedules/SchedulesPage'
import StaffPage from '../pages/staff/StaffPage'
import { Layout } from './Layout'
import { PAGE_ROLES } from './nav'
import NotFoundPage from './NotFoundPage'

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      {/* Pages after login, with the sidebar */}
      <Route
        element={
          <RequireRole>
            <Layout />
          </RequireRole>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route
          path="/patients"
          element={
            <RequireRole roles={PAGE_ROLES.patients}>
              <PatientsPage />
            </RequireRole>
          }
        />
        <Route
          path="/appointments"
          element={
            <RequireRole roles={PAGE_ROLES.appointments}>
              <AppointmentsPage />
            </RequireRole>
          }
        />
        <Route
          path="/admissions"
          element={
            <RequireRole roles={PAGE_ROLES.admissions}>
              <AdmissionsPage />
            </RequireRole>
          }
        />
        <Route
          path="/medical-records"
          element={
            <RequireRole roles={PAGE_ROLES.medicalRecords}>
              <MedicalRecordsPage />
            </RequireRole>
          }
        />
        <Route
          path="/prescriptions"
          element={
            <RequireRole roles={PAGE_ROLES.prescriptions}>
              <PrescriptionsPage />
            </RequireRole>
          }
        />
        <Route path="/departments" element={<DepartmentsPage />} />
        <Route path="/doctors" element={<DoctorsPage />} />
        <Route path="/schedules" element={<SchedulesPage />} />
        <Route
          path="/inventory"
          element={
            <RequireRole roles={PAGE_ROLES.inventory}>
              <InventoryPage />
            </RequireRole>
          }
        />
        <Route
          path="/staff"
          element={
            <RequireRole roles={PAGE_ROLES.staff}>
              <StaffPage />
            </RequireRole>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
