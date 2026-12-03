import { healthService } from "../services/health.service.js";
import { ApiResponse } from "../utils/ApiResponse.js";

class HealthController {
  getHealth = async (req, res, next) => {
    try {
      const data = healthService.getHealthStatus();
      return new ApiResponse(200, data, "Server is healthy").send(res);
    } catch (error) {
      next(error);
    }
  };

  getDbHealth = async (req, res, next) => {
    try {
      const data = await healthService.getDatabaseHealth();
      return new ApiResponse(200, data, "Database connection is healthy").send(res);
    } catch (error) {
      next(error);
    }
  };
}

export const healthController = new HealthController();
