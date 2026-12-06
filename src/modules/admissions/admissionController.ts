import type { Request, Response } from 'express'
import { HttpError } from '../../errors/HttpError'
import {
  admissionService,
  type AdmissionUser,
} from './admissionService'

function currentUser(req: Request): AdmissionUser {
  if (!req.user) {
    throw new HttpError(401, 'Authentication required.')
  }

  return req.user
}

export const admissionController = {
  async list(req: Request, res: Response): Promise<void> {
    const result = await admissionService.list(
      req.query,
      currentUser(req),
    )

    res.json(result)
  },

  async get(req: Request, res: Response): Promise<void> {
    const admission = await admissionService.getById(
      req.params.id,
      currentUser(req),
    )

    res.json({ data: admission })
  },

  async create(req: Request, res: Response): Promise<void> {
    const admission = await admissionService.create(
      req.body,
      currentUser(req),
    )

    res.locals.auditAdmissionId = admission.admissionId

    res
      .location(`/api/admissions/${admission.admissionId}`)
      .status(201)
      .json({ data: admission })
  },

  async update(req: Request, res: Response): Promise<void> {
    const admission = await admissionService.update(
      req.params.id,
      req.body,
      currentUser(req),
    )

    res.json({ data: admission })
  },

  async discharge(req: Request, res: Response): Promise<void> {
    const admission = await admissionService.discharge(
      req.params.id,
      req.body,
      currentUser(req),
    )

    res.json({ data: admission })
  },

  async delete(req: Request, res: Response): Promise<void> {
    await admissionService.delete(
      req.params.id,
      currentUser(req),
    )

    res.status(204).end()
  },

  async availableBeds(req: Request, res: Response): Promise<void> {
    const result = await admissionService.availableBeds(req.query)

    res.json(result)
  },
}