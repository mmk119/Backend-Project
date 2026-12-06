import type { PoolClient } from 'pg'
import { parseId, parseInput } from '../../common/schemas'
import { HttpError } from '../../errors/HttpError'
import { withTransaction } from '../../db/transaction'
import { buildPagination, type Pagination } from '../../utils/pagination'
import type { UserRole } from '../auth/authRepository'
import {
  createAdmissionSchema,
  updateAdmissionSchema,
  dischargeAdmissionSchema,
  listAdmissionsSchema,
  listAvailableBedsSchema,
} from './admissionSchema'
import {
  admissionRepository,
  type Admission,
  type AvailableBed,
} from './admissionRepository'

export interface AdmissionUser {
  role: UserRole
  doctorId: number | null
}

export function ensureOwnership(
  doctorId: number,
  user: AdmissionUser,
): void {
  if (user.role === 'Doctor' && doctorId !== user.doctorId) {
    throw new HttpError(403, 'You can only access your own admissions.')
  }
}

export function ensureActive(admission: Admission): void {
  if (admission.dischargeDate !== null) {
    throw new HttpError(409, 'This patient has already been discharged.')
  }
}

async function ensureDoctor(
  client: PoolClient,
  doctorId: number,
): Promise<void> {
  const doctor = await admissionRepository.findDoctor(client, doctorId)

  if (!doctor) {
    throw new HttpError(404, 'Doctor not found.')
  }

  if (!doctor.isActive) {
    throw new HttpError(409, 'This doctor is not active.')
  }
}

async function requireAdmission(
  id: number,
  client?: PoolClient,
): Promise<Admission> {
  const admission = await admissionRepository.findById(id, client)

  if (!admission) {
    throw new HttpError(404, 'Admission not found.')
  }

  return admission
}

async function lockAdmission(
  client: PoolClient,
  id: number,
): Promise<Admission> {
  const exists = await admissionRepository.lock(client, id)

  if (!exists) {
    throw new HttpError(404, 'Admission not found.')
  }

  return requireAdmission(id, client)
}

export const admissionService = {
  async list(
    query: unknown,
    user: AdmissionUser,
  ): Promise<{ data: Admission[]; pagination: Pagination }> {
    const filters = parseInput(listAdmissionsSchema, query)

    if (user.role === 'Doctor') {
      if (!user.doctorId) {
        throw new HttpError(403, 'Doctor account is not linked.')
      }

      filters.doctorId = user.doctorId
    }

    const { rows, total } = await admissionRepository.findAll(filters)

    return {
      data: rows,
      pagination: buildPagination(filters.page, filters.limit, total),
    }
  },

  async getById(
    value: unknown,
    user: AdmissionUser,
  ): Promise<Admission> {
    const id = parseId(value, 'Admission id')
    const admission = await requireAdmission(id)

    ensureOwnership(admission.doctorId, user)

    return admission
  },

  async create(
    input: unknown,
    user: AdmissionUser,
  ): Promise<Admission> {
    const data = parseInput(createAdmissionSchema, input)

    ensureOwnership(data.doctorId, user)

    return withTransaction(async (client) => {
      await ensureDoctor(client, data.doctorId)

      const id = await admissionRepository.create(client, data)

      return requireAdmission(id, client)
    })
  },

  async update(
    value: unknown,
    input: unknown,
    user: AdmissionUser,
  ): Promise<Admission> {
    const id = parseId(value, 'Admission id')
    const changes = parseInput(updateAdmissionSchema, input)

    if (user.role !== 'Admin' && changes.doctorId !== undefined) {
      throw new HttpError(403, 'Only an admin can change the assigned doctor.')
    }

    if (user.role === 'Nurse' && changes.bedId !== undefined) {
      throw new HttpError(403, 'Nurses cannot change the assigned bed.')
    }

    return withTransaction(async (client) => {
      const admission = await lockAdmission(client, id)

      ensureOwnership(admission.doctorId, user)
      ensureActive(admission)

      const updated = {
        bedId: changes.bedId ?? admission.bedId,
        doctorId: changes.doctorId ?? admission.doctorId,
        reason: changes.reason ?? admission.reason,
      }

      if (updated.doctorId !== admission.doctorId) {
        await ensureDoctor(client, updated.doctorId)
      }

      await admissionRepository.update(client, id, updated)

      return requireAdmission(id, client)
    })
  },

  async discharge(
    value: unknown,
    input: unknown,
    user: AdmissionUser,
  ): Promise<Admission> {
    const id = parseId(value, 'Admission id')

    parseInput(
      dischargeAdmissionSchema,
      input === undefined ? {} : input,
    )

    return withTransaction(async (client) => {
      const admission = await lockAdmission(client, id)

      ensureOwnership(admission.doctorId, user)
      ensureActive(admission)

      await admissionRepository.discharge(client, id)

      return requireAdmission(id, client)
    })
  },

  // Admin-only correction of an active, mistaken admission.
  async delete(
    value: unknown,
    user: AdmissionUser,
  ): Promise<void> {
    if (user.role !== 'Admin') {
      throw new HttpError(403, 'Only an admin can delete admissions.')
    }

    const id = parseId(value, 'Admission id')

    await withTransaction(async (client) => {
      const admission = await lockAdmission(client, id)

      ensureActive(admission)

      await admissionRepository.delete(client, id)
    })
  },

  async availableBeds(
    query: unknown,
  ): Promise<{ data: AvailableBed[]; pagination: Pagination }> {
    const filters = parseInput(listAvailableBedsSchema, query)

    const { rows, total } =
      await admissionRepository.findAvailableBeds(filters)

    return {
      data: rows,
      pagination: buildPagination(filters.page, filters.limit, total),
    }
  },
}