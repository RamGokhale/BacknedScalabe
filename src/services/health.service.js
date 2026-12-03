import os from "os";
import { baseDao } from "../daos/base.dao.js";

class HealthService {
  getHealthStatus() {
    return {
      status: "UP",
      hostname: os.hostname(),
      port: process.env.PORT || 5000,
      processId: process.pid,
      uptime: process.uptime(),
      timestamp: new Date().toISOString()
    };
  }

  async getDatabaseHealth() {
    const result = await baseDao.query(
      "SELECT 1 AS connected, @@SERVERNAME AS dbServer, DB_NAME() AS dbName, GETUTCDATE() AS dbTime"
    );

    return {
      status: "UP",
      hostname: os.hostname(),
      port: process.env.PORT || 5000,
      database: result.recordset[0]
    };
  }
}

export const healthService = new HealthService();
