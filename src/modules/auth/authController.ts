import type { Request, Response } from "express";

import { authService } from "./authService";
import { HttpError } from "../../errors/HttpError";

import {
  setAuthCookie,
  clearAuthCookie,
  setRefreshCookie,
  getRefreshCookie,
  clearRefreshCookie,
} from "../../utils/cookies";

export const authController = {
  async register(req: Request, res: Response): Promise<void> {
    const user = await authService.register(req.body);
    res.locals.auditSubjectUserId = user.id;

    res.status(201).json({ data: user });
  },

  async login(req: Request, res: Response): Promise<void> {
    const result = await authService.login(req.body);
    res.locals.auditSubjectUserId = result.user.id;

    setAuthCookie(res, result.token);

    setRefreshCookie(res, result.refreshToken, result.expiresAt);

    res.setHeader("Cache-Control", "no-store");
    res.json({ data: result.user });
  },

  async refresh(req: Request, res: Response): Promise<void> {
    const refreshToken = getRefreshCookie(req);

    if (!refreshToken) {
      throw new HttpError(401, "Refresh token is required.");
    }

    const result = await authService.refresh(refreshToken);
    res.locals.auditSubjectUserId = result.user.id;

    setAuthCookie(res, result.token);

    setRefreshCookie(res, result.refreshToken, result.expiresAt);

    res.setHeader("Cache-Control", "no-store");
    res.json({ data: result.user });
  },

  async logout(req: Request, res: Response): Promise<void> {
    const refreshToken = getRefreshCookie(req);

    await authService.logout(refreshToken);

    clearAuthCookie(res);
    clearRefreshCookie(res);

    res.setHeader("Cache-Control", "no-store");
    res.status(204).send();
  },

  async me(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw new HttpError(401, "Authentication required.");
    }

    const user = await authService.getCurrentUser(req.user.id);

    res.setHeader("Cache-Control", "no-store");
    res.json({ data: user });
  },
};
