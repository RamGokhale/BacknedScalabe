import { AppError } from "../utils/AppError.js";

// WHAT: Turns any unmatched route into a 404 AppError.
// WHY: Unknown URLs get the same JSON error shape as everything else.
export const notFound = (req, _res, next) => {
  next(AppError.notFound(`Route ${req.originalUrl} not found`));
};
