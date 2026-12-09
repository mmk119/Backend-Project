import type { UserRow } from "../modules/auth/authRepository";

declare global {
  namespace Express {
    interface Request {
      user?: Pick<UserRow, "id" | "role" | "doctorId" | "nurseId">;
    }
  }
}

export {};
