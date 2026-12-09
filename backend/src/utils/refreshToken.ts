import { randomBytes, createHash } from "node:crypto";

export function generateRefreshToken(): string {
  return randomBytes(32).toString("hex");
}

export function hashRefreshToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function isValidRefreshToken(token: string): boolean {
  return /^[a-f0-9]{64}$/.test(token);
}
