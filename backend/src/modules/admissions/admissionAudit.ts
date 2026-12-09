import type { RequestHandler } from 'express'

type AdmissionEvent =
  | 'admission.create'
  | 'admission.update'
  | 'admission.discharge'
  | 'admission.delete'

export function auditAdmission(
  event: AdmissionEvent,
): RequestHandler {
  return (req, res, next) => {
    const actorUserId = req.user?.id
    const actorRole = req.user?.role

    const routeId = Number(req.params.id)

    res.once('finish', () => {
      const status = res.statusCode

      const outcome =
        status >= 200 && status < 300
          ? 'success'
          : status >= 400 && status < 500
            ? 'rejected'
            : 'failed'

      const admissionId =
        res.locals.auditAdmissionId ?? routeId

      try {
        console.info(JSON.stringify({
          timestamp: new Date().toISOString(),
          level: outcome === 'success' ? 'info' : 'warn',
          category: 'admission_audit',
          event,
          outcome,
          requestId: res.getHeader('X-Request-ID'),
          actorUserId,
          actorRole,
          admissionId:
            Number.isSafeInteger(admissionId)
            && admissionId > 0
            && admissionId <= 2147483647
              ? admissionId
              : undefined,
          status,
        }))
      } catch {
        // Audit logging must not interrupt the API.
      }
    })

    next()
  }
}