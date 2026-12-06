import { Router } from "express";
import authRouter from "./auth.route.js";
import healthRouter from "./health.route.js";
import walletRouter from "./wallet.route.js";

const router = Router();

router.use("/auth", authRouter);
router.use("/health", healthRouter);
router.use("/wallet", walletRouter);

export default router;
