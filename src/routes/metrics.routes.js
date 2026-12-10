import { Router } from "express";
import { metricsController } from "../controllers/metrics.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/overview", authenticate, metricsController.getOverview);

export default router;
