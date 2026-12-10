import { baseRepository as defaultBaseRepository } from "../repositories/base.repository.js";
import { getNodeInfo } from "../utils/nodeInfo.js";

export class HealthService {
  constructor(dbRepo = defaultBaseRepository) {
    this.dbRepo = dbRepo;
  }

  getLiveness() {
    return {
      status: "UP",
      ...getNodeInfo(),
      uptime: process.uptime(),
      timestamp: new Date().toISOString()
    };
  }

  async getReadiness() {
    const database = await this.dbRepo.ping();
    return {
      status: "UP",
      ...getNodeInfo(),
      database
    };
  }
}

export const healthService = new HealthService();
