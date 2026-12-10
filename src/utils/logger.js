// WHAT: A tiny structured logger that prints JSON lines and hides secret fields.
// WHY: PM2/CloudWatch can parse JSON logs, and passwords/tokens never leak into log files.

const SENSITIVE_KEYS = ["password", "passwordhash", "token", "accesstoken", "authorization", "secret", "cookie"];
const REDACTED = "[REDACTED]";

const isSensitiveKey = (key) => SENSITIVE_KEYS.some((word) => key.toLowerCase().includes(word));

// WHAT: Deep-copies metadata and replaces sensitive values with [REDACTED].
// WHY: Callers can log objects freely without worrying about leaking credentials.
export const redact = (value) => {
  if (value instanceof Error) {
    return { name: value.name, message: value.message, code: value.code, stack: value.stack };
  }
  if (Array.isArray(value)) {
    return value.map(redact);
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, inner]) => [key, isSensitiveKey(key) ? REDACTED : redact(inner)])
    );
  }
  return value;
};

const write = (level, message, meta) => {
  if (process.env.NODE_ENV === "test") {
    return;
  }
  const line = JSON.stringify({ time: new Date().toISOString(), level, message, ...redact(meta || {}) });
  const stream = level === "error" || level === "warn" ? console.error : console.log;
  stream(line);
};

export const logger = {
  info: (message, meta) => write("info", message, meta),
  warn: (message, meta) => write("warn", message, meta),
  error: (message, meta) => write("error", message, meta)
};
