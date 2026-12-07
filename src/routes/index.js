import { Router } from "express";
import authRouter from "./auth.route.js";
import healthRouter from "./health.route.js";
import usersRouter from "./users.route.js";
import walletRouter from "./wallet.route.js";

const router = Router();

router.use("/auth", authRouter);
router.use("/health", healthRouter);
router.use("/users", usersRouter);
router.use("/wallet", walletRouter);

export default router;
