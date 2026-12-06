import { Router } from "express";
import { auditAuth } from "../../middleware/auditAuth";

import { authController } from "./authController";
import { authenticate } from "../../middleware/authenticate";
import { authorize } from "../../middleware/authorize";

export const authRoutes: Router = Router();

authRoutes.post(
  "/register",
  auditAuth("auth.register"),
  authenticate,
  authorize("Admin"),
  authController.register
);

authRoutes.post("/login", auditAuth("auth.login"), authController.login);

authRoutes.post("/refresh", auditAuth("auth.refresh"), authController.refresh);

authRoutes.post("/logout", auditAuth("auth.logout"), authController.logout);

authRoutes.get("/me", auditAuth("auth.profile"), authenticate, authController.me);
