import { RATE_LIMIT } from "../config/constants.js";
import { env } from "../config/env.js";
import { logger } from "../utils/logger.js";

const buildHeaders = (res, max, entry, now) => {
  const resetSeconds = Math.max(Math.ceil((entry.resetAt - now) / 1000), 1);
  res.setHeader("RateLimit-Limit", String(max));
  res.setHeader("RateLimit-Remaining", String(Math.max(max - entry.count, 0)));
  res.setHeader("RateLimit-Reset", String(resetSeconds));
  return resetSeconds;
};

const getEntry = (hits, key, windowMs, now) => {
  const existing = hits.get(key);
  if (existing && existing.resetAt > now) {
    return existing;
  }
  if (!existing && hits.size >= RATE_LIMIT.MAX_TRACKED_IPS) {
    hits.delete(hits.keys().next().value);
  }
  return { count: 0, resetAt: now + windowMs };
};

export const createRateLimiter = ({ windowMs, max, message, skip = () => false }) => {
  const hits = new Map();

  return (req, res, next) => {
    if (!env.RATE_LIMIT_ENABLED || skip(req)) {
      return next();
    }

    const now = Date.now();
    const key = req.ip || "unknown";
    const entry = getEntry(hits, key, windowMs, now);
    entry.count += 1;
    hits.set(key, entry);

    const resetSeconds = buildHeaders(res, max, entry, now);
    if (entry.count <= max) {
      return next();
    }

    logger.warn("Rate limit exceeded", { ip: key, path: req.originalUrl });
    res.setHeader("Retry-After", String(resetSeconds));
    return res.status(429).json({ success: false, statusCode: 429, message });
  };
};

export const apiLimiter = createRateLimiter({
  windowMs: RATE_LIMIT.WINDOW_MS,
  max: RATE_LIMIT.API_MAX_REQUESTS,
  message: "Too many requests, please try again later",
  skip: (req) => req.path.startsWith("/health")
});

export const authLimiter = createRateLimiter({
  windowMs: RATE_LIMIT.WINDOW_MS,
  max: RATE_LIMIT.AUTH_MAX_REQUESTS,
  message: "Too many authentication attempts, please try again later"
});
