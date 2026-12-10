import { isProduction } from "../config/env.js";
import { logger } from "../utils/logger.js";

const resolveStatus = (err) => {
  if (err.statusCode) return err.statusCode;
  if (err.type === "entity.too.large") return 413;
  if (err.type === "entity.parse.failed") return 400;
  return 500;
};

// Central error middleware: logs 5xx errors and hides internal details in production.
export const errorHandler = (err, req, res, _next) => {
  const statusCode = resolveStatus(err);
  const isServerError = statusCode >= 500;

  if (isServerError) {
    logger.error("Unhandled error", { method: req.method, path: req.originalUrl, error: err });
  }

  const message = isServerError && isProduction ? "Internal Server Error" : err.message;
  res.status(statusCode).json({ success: false, statusCode, message });
};
