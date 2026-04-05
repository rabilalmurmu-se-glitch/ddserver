import express from "express";
import {
  forgotPassword,
  getMe,
  getUserByEmail,
  getUserById,
  login,
  register,
  resetPassword,
  updateMe,
} from "../controllers/authController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { validateRequest } from "../middleware/validateRequest.js";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  updateUserSchema,
} from "../validations/authValidation.js";

const router = express.Router();

router.post("/register", validateRequest(registerSchema), register);
router.post("/login", validateRequest(loginSchema), login);
router.post(
  "/forgot-password",
  validateRequest(forgotPasswordSchema),
  forgotPassword
);
router.post(
  "/reset-password",
  validateRequest(resetPasswordSchema),
  resetPassword
);
router.get("/user", getUserByEmail);
router.get("/user-by-id", getUserById);
router.get("/me", authenticate, getMe);
router.patch("/me", authenticate, validateRequest(updateUserSchema), updateMe);

export default router;
