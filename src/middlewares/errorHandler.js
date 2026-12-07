export const errorHandler = (err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      statusCode: 400,
      message: "Invalid JSON payload"
    });
  }

  const statusCode = err.statusCode || 500;
  if (statusCode >= 500) {
    console.error(err);
  }

  const isDev = process.env.NODE_ENV === "development";
  const message =
    statusCode === 500 && !isDev
      ? "Internal Server Error"
      : err.message || "Internal Server Error";

  return res.status(statusCode).json({
    success: false,
    statusCode,
    message
  });
};
