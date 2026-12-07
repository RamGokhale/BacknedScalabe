import { Router } from "express";
import { usersController } from "../controllers/users.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import { validate } from "../validations/index.js";
import { listUsersQuerySchema, userIdParamSchema } from "../validations/users.validation.js";

const router = Router();

router.get("/stats", authenticate, usersController.getStats);
router.get("/", authenticate, validate(listUsersQuerySchema, "query"), usersController.listUsers);
router.get("/:id", authenticate, validate(userIdParamSchema, "params"), usersController.getUserDetail);

export default router;
