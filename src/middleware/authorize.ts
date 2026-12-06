import type { RequestHandler } from "express";
import type { UserRole } from "../modules/auth/authRepository";
import { HttpError } from "../errors/HttpError";

export function authorize(...allowedRoles: UserRole[]): RequestHandler {
  return (req, _res, next): void => {
    if (!req.user) {
      throw new HttpError(401, "Authentication required.");
    }

    if (!allowedRoles.includes(req.user.role)) {
      throw new HttpError(
        403,
        "You do not have permission to perform this action."
      );
    }

    next();
  };
}
