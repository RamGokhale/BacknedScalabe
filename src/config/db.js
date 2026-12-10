import sql from "mssql";
import { env } from "./env.js";
import { DB } from "./constants.js";
import { logger } from "../utils/logger.js";

// WHAT: Owns one shared MSSQL connection pool for the whole Node process.
// WHY: Opening a connection per request is slow; a pool reuses up to DB_POOL_MAX connections.

let pool = null;
let connecting = null;

const buildConfig = () => ({
  server: env.DB_HOST,
  port: env.DB_PORT,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  connectionTimeout: DB.CONNECT_TIMEOUT_MS,
  requestTimeout: DB.REQUEST_TIMEOUT_MS,
  pool: { max: env.DB_POOL_MAX, min: 0, idleTimeoutMillis: DB.IDLE_TIMEOUT_MS },
  options: { encrypt: env.DB_ENCRYPT, trustServerCertificate: env.DB_TRUST_CERT }
});

// WHAT: Clears the cached pool so the next query opens a fresh one.
// WHY: This is our "reconnect": after a network blip the app heals itself on the next request.
const resetPool = () => {
  pool = null;
  connecting = null;
};

// WHAT: Returns a connected pool, creating it lazily on first use.
// WHY: Concurrent callers share one in-flight connect promise instead of opening many pools.
export const getPool = async () => {
  if (pool?.connected) {
    return pool;
  }

  if (!connecting) {
    const newPool = new sql.ConnectionPool(buildConfig());
    newPool.on("error", (error) => {
      logger.error("MSSQL pool error, will reconnect on next query", { error });
      resetPool();
    });

    connecting = newPool
      .connect()
      .then((connected) => {
        pool = connected;
        return connected;
      })
      .catch((error) => {
        resetPool();
        throw error;
      });
  }

  return connecting;
};

export const getPoolStats = () => ({
  connected: Boolean(pool?.connected),
  size: pool?.size ?? 0,
  available: pool?.available ?? 0,
  pending: pool?.pending ?? 0
});

export const closeDB = async () => {
  if (pool) {
    await pool.close();
  }
  resetPool();
};

export { sql };
