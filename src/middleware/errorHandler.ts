import type { ErrorRequestHandler } from "express";
import { HttpError } from "../errors/HttpError";
import { fromDatabaseError } from "../errors/pgErrors";
import { logServerError } from "../utils/errorLogger";

function isClientError(status: unknown): status is number {
  return (
    typeof status === "number" &&
    Number.isInteger(status) &&
    status >= 400 &&
    status < 500
  );
}

// Handle known errors
function toHttpError(error: unknown): HttpError | null {
  if (error instanceof HttpError) {
    return error;
  }

  const databaseError = fromDatabaseError(error);

  if (databaseError) {
    return databaseError;
  }

  if (typeof error === "object" && error !== null) {
    if ("type" in error) {
      if (error.type === "entity.parse.failed") {
        return new HttpError(400, "Request body must be valid JSON.");
      }

      if (error.type === "entity.too.large") {
        return new HttpError(413, "Request body is too large.");
      }
    }

    if ("status" in error && isClientError(error.status)) {
      if (error.status === 415) {
        return new HttpError(415, "Unsupported media type.");
      }

      return new HttpError(error.status, "Invalid request.");
    }
  }

  return null;
}

// Send error response
export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  req,
  res,
  next
) => {
  if (res.headersSent) {
    return next(error);
  }

  const httpError = toHttpError(error);

  if (httpError && isClientError(httpError.status)) {
    res.status(httpError.status).json({
      error: httpError.message,
      details: httpError.details,
    });

    return;
  }

  // Log unexpected errors without sensitive data
  logServerError(error, req, res);

  res.status(500).json({
    error: "Internal server error.",
  });
};
