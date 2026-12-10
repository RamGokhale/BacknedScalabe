import { usersService } from "../services/users.service.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const usersController = {
  getStats: asyncHandler(async (_req, res) => {
    const data = await usersService.getScaleStats();
    return new ApiResponse(200, data, "Scale statistics fetched successfully").send(res);
  }),

  listUsers: asyncHandler(async (req, res) => {
    const data = await usersService.listUsers(req.query);
    return new ApiResponse(200, data, "Users fetched successfully").send(res);
  }),

  getUserDetail: asyncHandler(async (req, res) => {
    const data = await usersService.getUserDetail(req.params.id);
    return new ApiResponse(200, data, "User details fetched successfully").send(res);
  })
};
