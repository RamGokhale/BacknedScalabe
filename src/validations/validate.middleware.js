import { AppError } from "../utils/AppError.js";

// WHAT: Middleware factory that validates req.body / req.query / req.params with a zod schema.
// WHY: The DTO/validation layer - controllers only ever receive clean, typed input.
export const validate = (schema, source = "body") => (req, _res, next) => {
  const result = schema.safeParse(req[source]);

  if (!result.success) {
    const message = result.error.issues
      .map((issue) => `${issue.path.join(".") || source}: ${issue.message}`)
      .join("; ");
    return next(AppError.badRequest(message));
  }

  req[source] = result.data;
  return next();
};
