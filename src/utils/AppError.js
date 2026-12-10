// WHAT: A known, expected error (bad input, not found, unauthorized) with an HTTP status.
// WHY: Services throw AppError and the central error handler turns it into a clean response.
export class AppError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.isOperational = true;
  }

  static badRequest(message) {
    return new AppError(400, message);
  }

  static unauthorized(message = "Authentication required") {
    return new AppError(401, message);
  }

  static notFound(message = "Resource not found") {
    return new AppError(404, message);
  }

  static conflict(message) {
    return new AppError(409, message);
  }
}
