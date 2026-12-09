import { rateLimit } from "express-rate-limit";
import { HttpError } from "../errors/HttpError";

const FIFTEEN_MINUTES = 15 * 60 * 1000;

export function createAuthRateLimiter(
  limit: number,
  identifier: string,
  skipSuccessfulRequests = false,
  windowMs = FIFTEEN_MINUTES
) {
  return rateLimit({
    windowMs,
    limit,
    identifier,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skipSuccessfulRequests,
    handler: (_req, res, next) => {
      res.setHeader("Cache-Control", "no-store");

      next(
        new HttpError(
          429,
          "Too many requests. Please try again later."
        )
      );
    },
  });
}

export const loginRateLimit = createAuthRateLimiter(
  10,
  "auth-login",
  true
);

export const registerRateLimit = createAuthRateLimiter(
  20,
  "auth-register"
);

export const refreshRateLimit = createAuthRateLimiter(
  60,
  "auth-refresh"
);