import { authService } from "../services/auth.service.js";
import { ApiResponse } from "../utils/ApiResponse.js";

class AuthController {
  signup = async (req, res, next) => {
    try {
      const data = await authService.signup(req.body);
      return new ApiResponse(201, data, "Account created successfully").send(res);
    } catch (error) {
      next(error);
    }
  };

  login = async (req, res, next) => {
    try {
      const data = await authService.login(req.body);
      return new ApiResponse(200, data, "Login successful").send(res);
    } catch (error) {
      next(error);
    }
  };

  getMe = async (req, res, next) => {
    try {
      const data = await authService.getProfile(req.user.id);
      return new ApiResponse(200, data, "Profile fetched successfully").send(res);
    } catch (error) {
      next(error);
    }
  };
}

export const authController = new AuthController();
