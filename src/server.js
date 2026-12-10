import { app } from "./app.js";
import { SHUTDOWN_TIMEOUT_MS } from "./config/constants.js";
import { closeDB, getPool } from "./config/db.js";
import { env } from "./config/env.js";
import { logger } from "./utils/logger.js";

const server = app.listen(env.PORT, () => {
  logger.info("Server running", { port: env.PORT });
  getPool().catch((error) => logger.warn("DB warmup failed, will connect on first request", { error: error.message }));
});

let closing = false;
const shutdown = async (signal) => {
  if (closing) return;
  closing = true;
  logger.info("Shutting down", { signal });

  const forceExit = setTimeout(() => process.exit(1), SHUTDOWN_TIMEOUT_MS);
  forceExit.unref();

  server.close(async () => {
    await closeDB();
    process.exit(0);
  });
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
process.on("unhandledRejection", (reason) => logger.error("Unhandled promise rejection", { reason }));
