import type { RequestHandler } from "express";
import type { AuditEvent } from "../utils/auditLogger";
import { logAuditEvent, safeUserId } from "../utils/auditLogger";

export function auditAuth(event: AuditEvent): RequestHandler {
  return (req, res, next): void => {
    res.once("finish", () => {
      const requestId = res.getHeader("X-Request-ID");

      try {
        logAuditEvent({
          event,
          requestId:
            typeof requestId === "string"
              ? requestId
              : undefined,
          actorUserId: safeUserId(req.user?.id),
          subjectUserId: safeUserId(
            res.locals.auditSubjectUserId
          ),
          status: res.statusCode,
        });
      } catch {
        // Logging failures must not crash the application.
        console.warn("Security audit logging failed.");
      }
    });

    next();
  };
}