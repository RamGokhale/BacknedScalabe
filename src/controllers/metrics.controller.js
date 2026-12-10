import { metricsService } from "../services/metrics.service.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const metricsController = {
  getOverview: asyncHandler(async (_req, res) => {
    const data = await metricsService.getInfrastructureOverview();
    return new ApiResponse(200, data, "Infrastructure metrics fetched successfully").send(res);
  })
};
