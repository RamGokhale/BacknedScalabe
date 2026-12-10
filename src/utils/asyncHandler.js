// WHAT: Wraps an async route handler and forwards any thrown error to next().
// WHY: Controllers stay free of repeated try/catch; the central error handler does the work.
export const asyncHandler = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};
