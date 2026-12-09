// Sidebar links and the roles that see them
import type { Role } from '../api/auth'

export interface NavLinkItem {
  to: string
  label: string
  roles: Role[]
}

export interface NavGroup {
  title: string
  links: NavLinkItem[]
}

const ALL: Role[] = ['Admin', 'Doctor', 'Nurse', 'Receptionist', 'Pharmacist']

export const PAGE_ROLES = {
  dashboard: ALL,
  patients: ['Admin', 'Receptionist', 'Doctor', 'Nurse'],
  appointments: ['Admin', 'Receptionist', 'Doctor', 'Nurse'],
  admissions: ['Admin', 'Receptionist', 'Doctor', 'Nurse'],
  medicalRecords: ['Admin', 'Doctor', 'Nurse'],
  prescriptions: ['Admin', 'Doctor', 'Nurse', 'Pharmacist'],
  inventory: ['Admin', 'Doctor', 'Nurse', 'Pharmacist'],
  departments: ALL,
  doctors: ALL,
  schedules: ALL,
  staff: ['Admin'],
} satisfies Record<string, Role[]>

export const NAV: NavGroup[] = [
  {
    title: 'Today',
    links: [{ to: '/dashboard', label: 'Dashboard', roles: PAGE_ROLES.dashboard }],
  },
  {
    title: 'Patient care',
    links: [
      { to: '/patients', label: 'Patients', roles: PAGE_ROLES.patients },
      { to: '/appointments', label: 'Appointments', roles: PAGE_ROLES.appointments },
      { to: '/admissions', label: 'Admissions', roles: PAGE_ROLES.admissions },
      { to: '/medical-records', label: 'Medical records', roles: PAGE_ROLES.medicalRecords },
      { to: '/prescriptions', label: 'Prescriptions', roles: PAGE_ROLES.prescriptions },
    ],
  },
  {
    title: 'Hospital',
    links: [
      { to: '/departments', label: 'Departments', roles: PAGE_ROLES.departments },
      { to: '/doctors', label: 'Doctors', roles: PAGE_ROLES.doctors },
      { to: '/schedules', label: 'Doctor schedules', roles: PAGE_ROLES.schedules },
      { to: '/inventory', label: 'Inventory', roles: PAGE_ROLES.inventory },
    ],
  },
  {
    title: 'Administration',
    links: [{ to: '/staff', label: 'Staff accounts', roles: PAGE_ROLES.staff }],
  },
]
