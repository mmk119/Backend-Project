import type { Request, Response, CookieOptions } from "express";
import { env } from "../config/env";

const ACCESS_COOKIE_NAME = "access_token";
const REFRESH_COOKIE_NAME = "refresh_token";

const accessCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: env.nodeEnv === "production",
  sameSite: "strict",
  path: "/",
};

const refreshCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: env.nodeEnv === "production",
  sameSite: "strict",
  path: "/api/auth",
};

export function setAuthCookie(res: Response, token: string): void {
  res.cookie(ACCESS_COOKIE_NAME, token, accessCookieOptions);
}

export function getAuthCookie(req: Request): string | null {
  const token: unknown = req.cookies?.[ACCESS_COOKIE_NAME];

  return typeof token === "string" && token.length > 0 ? token : null;
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(ACCESS_COOKIE_NAME, accessCookieOptions);
}

export function setRefreshCookie(
  res: Response,
  token: string,
  expiresAt: Date
): void {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    ...refreshCookieOptions,
    expires: expiresAt,
  });
}

export function getRefreshCookie(req: Request): string | null {
  const token: unknown = req.cookies?.[REFRESH_COOKIE_NAME];

  return typeof token === "string" && token.length > 0 ? token : null;
}

export function clearRefreshCookie(res: Response): void {
  res.clearCookie(REFRESH_COOKIE_NAME, refreshCookieOptions);
}
