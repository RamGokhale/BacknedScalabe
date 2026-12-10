import { Router } from "express";
import { usersController } from "../controllers/users.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import { listUsersQuerySchema, userIdParamSchema } from "../validations/users.schema.js";
import { validate } from "../validations/validate.middleware.js";

const router = Router();

router.use(authenticate);
router.get("/stats", usersController.getStats);
router.get("/", validate(listUsersQuerySchema, "query"), usersController.listUsers);
router.get("/:id", validate(userIdParamSchema, "params"), usersController.getUserDetail);

export default router;
