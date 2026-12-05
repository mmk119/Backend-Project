import { randomUUID } from "node:crypto";
import type { RequestHandler } from "express";

// Assign a unique ID to each request
export const requestId: RequestHandler = (_req, res, next) => {
  const id = randomUUID();

  res.setHeader("X-Request-ID", id);

  next();
};
