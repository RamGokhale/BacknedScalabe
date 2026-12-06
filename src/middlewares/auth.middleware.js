import jwt from "jsonwebtoken";
import { ApiError } from "../utils/ApiError.js";

export const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next(new ApiError(401, "Authentication required"));
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next(new ApiError(401, "Authentication required"));
  }

  try {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      return next(new Error("Missing JWT_SECRET environment variable"));
    }

    const payload = jwt.verify(token, secret);
    req.user = {
      id: payload.sub,
      role: payload.role
    };
    return next();
  } catch {
    return next(new ApiError(401, "Invalid or expired token"));
  }
};
