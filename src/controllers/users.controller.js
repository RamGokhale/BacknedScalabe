import { usersService } from "../services/users.service.js";
import { ApiResponse } from "../utils/ApiResponse.js";

class UsersController {
  getStats = async (req, res, next) => {
    try {
      const data = await usersService.getScaleStats();
      return new ApiResponse(200, data, "Scale statistics fetched successfully").send(res);
    } catch (error) {
      next(error);
    }
  };

  listUsers = async (req, res, next) => {
    try {
      const data = await usersService.listUsers(req.query);
      return new ApiResponse(200, data, "Users fetched successfully").send(res);
    } catch (error) {
      next(error);
    }
  };

  getUserDetail = async (req, res, next) => {
    try {
      const data = await usersService.getUserDetail(req.params.id);
      return new ApiResponse(200, data, "User details fetched successfully").send(res);
    } catch (error) {
      next(error);
    }
  };
}

export const usersController = new UsersController();
