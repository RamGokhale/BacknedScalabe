const MAX_KEYS = 10000;

export const createRateLimiter = ({
  windowMs,
  max,
  message = "Too many requests, please try again later",
  skip = () => false
}) => {
  const hits = new Map();

  const timer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits.entries()) {
      if (entry.resetAt <= now) {
        hits.delete(key);
      }
    }
  }, windowMs);

  timer.unref();

  return (req, res, next) => {
    if (process.env.RATE_LIMIT_ENABLED === "false" || skip(req)) {
      return next();
    }

    const key = req.ip || "unknown";
    const now = Date.now();
    let entry = hits.get(key);

    if (!entry || entry.resetAt <= now) {
      if (!entry && hits.size >= MAX_KEYS) {
        hits.delete(hits.keys().next().value);
      }
      entry = { count: 0, resetAt: now + windowMs };
    }

    entry.count += 1;
    hits.set(key, entry);

    const resetSeconds = Math.max(Math.ceil((entry.resetAt - now) / 1000), 1);
    res.setHeader("RateLimit-Limit", String(max));
    res.setHeader("RateLimit-Remaining", String(Math.max(max - entry.count, 0)));
    res.setHeader("RateLimit-Reset", String(resetSeconds));

    if (entry.count > max) {
      console.warn(`[RATE_LIMIT] Blocked IP=${key} path=${req.originalUrl}`);
      res.setHeader("Retry-After", String(resetSeconds));
      return res.status(429).json({
        success: false,
        statusCode: 429,
        message
      });
    }

    return next();
  };
};

export const apiLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 100,
  skip: (req) => req.path.startsWith("/health")
});

export const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: "Too many authentication attempts, please try again later"
});
