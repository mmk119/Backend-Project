// import type { ErrorRequestHandler } from 'express'

// export const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, next) => {
//   if (res.headersSent) return next(error)

//   const candidateStatus =
//     typeof error === 'object' && error !== null && 'status' in error
//       ? error.status
//       : undefined
//   const status =
//     typeof candidateStatus === 'number' &&
//     Number.isInteger(candidateStatus) &&
//     candidateStatus >= 400 &&
//     candidateStatus < 500
//       ? candidateStatus
//       : 500

//   if (status === 500) {
//     console.error(error)
//   }

//   const message =
//     typeof error === 'object' &&
//     error !== null &&
//     'message' in error &&
//     typeof error.message === 'string'
//       ? error.message
//       : 'Internal server error.'

//   res.status(status).json({
//     error: status === 500 ? 'Internal server error.' : message,
//   })
// }

import type { ErrorRequestHandler } from "express";
import { HttpError } from "../errors/HttpError";
import { fromDatabaseError } from "../errors/pgErrors";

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
  console.error({
    requestId: res.getHeader("X-Request-ID"),
    method: req.method,
    status: 500,
    error: error instanceof Error ? error.name : "UnknownError",
  });

  res.status(500).json({
    error: "Internal server error.",
  });
};
