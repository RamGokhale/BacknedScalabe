const ONE_SECOND_MS = 1000;
const ONE_MINUTE_MS = 60 * ONE_SECOND_MS;
const ONE_DAY_MS = 24 * 60 * ONE_MINUTE_MS;

// 10 rounds is OWASP standard and ~4x faster than 12 under concurrent EC2 load.
export const BCRYPT_ROUNDS = 10;

export const AUTH = Object.freeze({
  COOKIE_NAME: "accessToken",
  TOKEN_TTL_DAYS: 30,
  TOKEN_TTL_MS: 30 * ONE_DAY_MS
});

export const WALLET = Object.freeze({
  DAILY_LOGIN_COINS: 10,
  DAILY_REWARD_REASON: "DAILY_LOGIN_REWARD",
  HISTORY_LIMIT: 50,
  INSPECTOR_HISTORY_LIMIT: 25,
  TX_TYPE_LABELS: Object.freeze({ 1: "CREDIT", 2: "DEBIT" }),
  TX_TYPE_CREDIT: 1
});

export const PAGINATION = Object.freeze({
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100
});

export const RATE_LIMIT = Object.freeze({
  WINDOW_MS: 15 * ONE_MINUTE_MS,
  API_MAX_REQUESTS: 100,
  AUTH_MAX_REQUESTS: 15,
  MAX_TRACKED_IPS: 10000
});

export const HTTP = Object.freeze({
  BODY_LIMIT: "100kb",
  TRUST_PROXY_HOPS: 2
});

export const DB = Object.freeze({
  CONNECT_TIMEOUT_MS: 15 * ONE_SECOND_MS,
  REQUEST_TIMEOUT_MS: 30 * ONE_SECOND_MS,
  IDLE_TIMEOUT_MS: 30 * ONE_SECOND_MS,
  DUPLICATE_KEY_ERRORS: Object.freeze([2601, 2627])
});

export const SHUTDOWN_TIMEOUT_MS = 10 * ONE_SECOND_MS;
