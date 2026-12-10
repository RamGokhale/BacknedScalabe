// WHAT: Builds the standard success JSON shape { success, statusCode, message, data }.
// WHY: Every endpoint responds in the same format, so the frontend parses one shape only.
export class ApiResponse {
  constructor(statusCode, data, message = "Success") {
    this.success = statusCode < 400;
    this.statusCode = statusCode;
    this.message = message;
    this.data = data;
  }

  send(res) {
    return res.status(this.statusCode).json({
      success: this.success,
      statusCode: this.statusCode,
      message: this.message,
      data: this.data
    });
  }
}
