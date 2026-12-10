import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { HTTP } from "./config/constants.js";
import { env } from "./config/env.js";
import { errorHandler } from "./middlewares/errorHandler.middleware.js";
import { notFound } from "./middlewares/notFound.middleware.js";
import { apiLimiter } from "./middlewares/rateLimiter.middleware.js";
import apiRoutes from "./routes/index.js";

const buildCorsOptions = (corsOrigin) => {
  const trimmed = corsOrigin.trim();
  if (!trimmed || trimmed === "*") {
    return { origin: "*", credentials: false };
  }
  return { origin: trimmed.split(",").map((origin) => origin.trim()), credentials: true };
};

export const app = express();

app.set("trust proxy", HTTP.TRUST_PROXY_HOPS);
app.disable("x-powered-by");

app.use(helmet());
app.use(cors(buildCorsOptions(env.CORS_ORIGIN)));
app.use(express.json({ limit: HTTP.BODY_LIMIT }));
app.use(cookieParser());

app.get("/", (_req, res) => {
  res.json({ status: "UP", message: "Server is running" });
});

app.use("/api", apiLimiter, apiRoutes);

app.use(notFound);
app.use(errorHandler);
