import jwt from "jsonwebtoken";
import express from "express";
import cookieParser from "cookie-parser";
import apiRoutes from "../../src/routes/index.js";
import { errorHandler } from "../../src/middlewares/errorHandler.middleware.js";
import { notFound } from "../../src/middlewares/notFound.middleware.js";

export const buildTestApp = () => {
  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use("/api", apiRoutes);
  app.use(notFound);
  app.use(errorHandler);
  return app;
};

export const signTestToken = (userId = 1) =>
  jwt.sign({ sub: userId, role: "user" }, process.env.JWT_SECRET, { expiresIn: "1h" });
