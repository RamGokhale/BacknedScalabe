import { Router } from "express";
import { walletController } from "../controllers/wallet.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/", authenticate, walletController.getWallet);

export default router;
