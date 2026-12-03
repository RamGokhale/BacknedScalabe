import sql from "mssql";

let poolInstance = null;
let poolConnectPromise = null;

const getDbConfig = () => {
  if (!process.env.DB_HOST || !process.env.DB_USER || !process.env.DB_PASSWORD) {
    throw new Error("Missing required database environment variables: DB_HOST, DB_USER, DB_PASSWORD");
  }

  return {
    server: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 1433,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || "master",
    pool: {
      max: Number(process.env.DB_POOL_MAX) || 10,
      min: 0,
      idleTimeoutMillis: 30000
    },
    options: {
      encrypt: process.env.DB_ENCRYPT !== "false",
      trustServerCertificate: process.env.DB_TRUST_CERT !== "false"
    }
  };
};

export const getPool = async () => {
  if (poolInstance?.connected) {
    return poolInstance;
  }

  if (!poolConnectPromise) {
    const pool = new sql.ConnectionPool(getDbConfig());
    pool.on("error", () => {
      poolInstance = null;
      poolConnectPromise = null;
    });

    poolConnectPromise = pool
      .connect()
      .then((connectedPool) => {
        poolInstance = connectedPool;
        return connectedPool;
      })
      .catch((error) => {
        poolInstance = null;
        poolConnectPromise = null;
        throw error;
      });
  }

  return poolConnectPromise;
};

export const connectDB = async () => {
  return getPool();
};

export const closeDB = async () => {
  if (poolInstance) {
    await poolInstance.close();
    poolInstance = null;
    poolConnectPromise = null;
  }
};

export { sql };
