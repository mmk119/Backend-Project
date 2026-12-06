import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { HttpError } from "../errors/HttpError";

export function generateToken(userId: number): string {
  return jwt.sign({}, env.jwtSecret, {
    subject: String(userId),
    expiresIn: env.jwtExpiresIn,
    algorithm: "HS256",
  });
}

export function verifyToken(token: string): number {
  try {
    const payload = jwt.verify(token, env.jwtSecret, {
      algorithms: ["HS256"],
    });

    if (
      typeof payload === "string" ||
      typeof payload.sub !== "string" ||
      !/^\d+$/.test(payload.sub) ||
      typeof payload.exp !== "number" ||
      !Number.isFinite(payload.exp)
    ) {
      throw new HttpError(401, "Invalid token.");
    }

    const userId = Number(payload.sub);

    if (!Number.isSafeInteger(userId) || userId < 1 || userId > 2147483647) {
      throw new HttpError(401, "Invalid token.");
    }

    return userId;
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new HttpError(401, "Token has expired.");
    }

    if (error instanceof jwt.JsonWebTokenError) {
      throw new HttpError(401, "Invalid token.");
    }

    throw error;
  }
}
