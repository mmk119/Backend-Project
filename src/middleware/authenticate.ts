import type { RequestHandler } from "express";
import { HttpError } from "../errors/HttpError";
import { getAuthCookie } from "../utils/cookies";
import { verifyToken } from "../utils/jwt";
import { authService } from "../modules/auth/authService";

export const authenticate: RequestHandler = async (
  req,
  _res,
  next
): Promise<void> => {
  const token = getAuthCookie(req);

  if (!token) {
    throw new HttpError(401, "Authentication required.");
  }

  const userId = verifyToken(token);

  const user = await authService.getCurrentUser(userId);

  req.user = {
    id: user.id,
    role: user.role,
    doctorId: user.doctorId,
    nurseId: user.nurseId,
  };

  next();
};
