import { Router } from "express";

import { authController } from "./authController";
import { authenticate } from "../../middleware/authenticate";
import { authorize } from "../../middleware/authorize";

export const authRoutes: Router = Router();

authRoutes.post(
  "/register",
  authenticate,
  authorize("Admin"),
  authController.register
);

authRoutes.post("/login", authController.login);

authRoutes.post("/refresh", authController.refresh);

authRoutes.post("/logout", authController.logout);

authRoutes.get("/me", authenticate, authController.me);
