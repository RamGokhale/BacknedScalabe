import { AUTH } from "../config/constants.js";
import { env } from "../config/env.js";
import { authService } from "../services/auth.service.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const cookieOptions = {
  httpOnly: true,
  secure: env.COOKIE_SECURE,
  sameSite: "lax",
  path: "/"
};

const setSessionCookie = (res, token) =>
  res.cookie(AUTH.COOKIE_NAME, token, { ...cookieOptions, maxAge: AUTH.TOKEN_TTL_MS });

export const authController = {
  signup: asyncHandler(async (req, res) => {
    const { user, accessToken } = await authService.signup(req.body);
    setSessionCookie(res, accessToken);
    return new ApiResponse(201, { user }, "Account created successfully").send(res);
  }),

  login: asyncHandler(async (req, res) => {
    const { user, accessToken, dailyReward } = await authService.login(req.body);
    setSessionCookie(res, accessToken);
    return new ApiResponse(200, { user, dailyReward }, "Login successful").send(res);
  }),

  logout: asyncHandler(async (_req, res) => {
    res.clearCookie(AUTH.COOKIE_NAME, cookieOptions);
    return new ApiResponse(200, null, "Logged out").send(res);
  }),

  getMe: asyncHandler(async (req, res) => {
    const user = await authService.getProfile(req.user.id);
    return new ApiResponse(200, user, "Profile fetched successfully").send(res);
  })
};
