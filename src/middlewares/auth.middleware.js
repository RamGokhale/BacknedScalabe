import jwt from "jsonwebtoken";
import { AUTH } from "../config/constants.js";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";

const BEARER_PREFIX = "Bearer ";

// Reads JWT from httpOnly cookie (browser) or Authorization Bearer header (CLI/API tests).
const extractToken = (req) => {
  const cookieToken = req.cookies?.[AUTH.COOKIE_NAME];
  if (cookieToken) return cookieToken;

  const header = req.headers.authorization || "";
  return header.startsWith(BEARER_PREFIX) ? header.slice(BEARER_PREFIX.length).trim() : null;
};

export const authenticate = (req, _res, next) => {
  const token = extractToken(req);
  if (!token) {
    return next(AppError.unauthorized());
  }

  try {
    const payload = jwt.verify(token, env.JWT_SECRET);
    req.user = { id: payload.sub, role: payload.role };
    return next();
  } catch {
    return next(AppError.unauthorized("Invalid or expired session"));
  }
};
