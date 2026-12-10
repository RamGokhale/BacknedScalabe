import { healthService } from "../services/health.service.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const healthController = {
  getHealth: asyncHandler(async (_req, res) => {
    return new ApiResponse(200, healthService.getLiveness(), "Server is healthy").send(res);
  }),

  getDbHealth: asyncHandler(async (_req, res) => {
    const data = await healthService.getReadiness();
    return new ApiResponse(200, data, "Database connection is healthy").send(res);
  })
};
