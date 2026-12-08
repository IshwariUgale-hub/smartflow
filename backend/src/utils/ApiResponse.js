export class ApiResponse {
  constructor(statusCode, message, data = null) {
    this.statusCode = statusCode;
    this.success = statusCode < 400;
    this.message = message;
    this.data = data;
  }

  static send(res, statusCode, message, data = null) {
    return res.status(statusCode).json({
      success: statusCode < 400,
      message,
      data,
    });
  }
}
