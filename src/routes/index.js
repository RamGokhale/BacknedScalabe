import { Router } from "express";
import authRoutes from "./auth.routes.js";
import healthRoutes from "./health.routes.js";
import metricsRoutes from "./metrics.routes.js";
import usersRoutes from "./users.routes.js";
import walletRoutes from "./wallet.routes.js";

const router = Router();

router.use("/health", healthRoutes);
router.use("/auth", authRoutes);
router.use("/wallet", walletRoutes);
router.use("/users", usersRoutes);
router.use("/metrics", metricsRoutes);

export default router;
