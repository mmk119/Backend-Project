export type AuditEvent =
  | "auth.login"
  | "auth.register"
  | "auth.refresh"
  | "auth.logout"
  | "auth.profile";

export type AuditOutcome =
  | "success"
  | "rejected"
  | "failed";

interface AuditEntry {
  event: AuditEvent;
  requestId?: string;
  actorUserId?: number;
  subjectUserId?: number;
  status: number;
}

export function auditOutcome(status: number): AuditOutcome {
  if (status >= 200 && status < 300) {
    return "success";
  }

  if (status >= 400 && status < 500) {
    return "rejected";
  }

  return "failed";
}

export function safeUserId(value: unknown): number | undefined {
  return typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value > 0 &&
    value <= 2147483647
    ? value
    : undefined;
}

export function logAuditEvent(entry: AuditEntry): void {
  const outcome = auditOutcome(entry.status);

  console.info(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      level: outcome === "success" ? "info" : "warn",
      category: "security_audit",
      event: entry.event,
      outcome,
      requestId: entry.requestId,
      actorUserId: safeUserId(entry.actorUserId),
      subjectUserId: safeUserId(entry.subjectUserId),
      status: entry.status,
    })
  );
}