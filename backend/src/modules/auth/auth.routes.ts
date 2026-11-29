import { Router } from "express";
import { AuthController } from "./auth.controller";
import { validate } from "../../middlewares/validate";
import { authenticate } from "../../middlewares/auth";
import rateLimit from "express-rate-limit";
import {
  loginSchema,
  registerSchema,
  refreshTokenSchema,
  verifyEmailSchema,
  resendEmailVerificationSchema,
  requestPasswordResetSchema,
  confirmPasswordResetSchema,
  requestAccountDeletionSchema,
  confirmAccountDeletionSchema,
} from "./auth.validation";

const router = Router();
const codeRequestLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === "test" ? 1000 : 10,
  standardHeaders: true,
  legacyHeaders: false,
});
const codeAttemptLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === "test" ? 1000 : 20,
  standardHeaders: true,
  legacyHeaders: false,
});

router.post("/register", validate(registerSchema), AuthController.register);
router.post("/login", validate(loginSchema), AuthController.login);
router.post("/refresh", validate(refreshTokenSchema), AuthController.refresh);
router.post("/verify-email", codeAttemptLimiter, validate(verifyEmailSchema), AuthController.verifyEmail);
router.post(
  "/email-verification/resend",
  codeRequestLimiter,
  validate(resendEmailVerificationSchema),
  AuthController.resendEmailVerification,
);
router.post(
  "/password-reset/request",
  codeRequestLimiter,
  validate(requestPasswordResetSchema),
  AuthController.requestPasswordReset,
);
router.post(
  "/password-reset/confirm",
  codeAttemptLimiter,
  validate(confirmPasswordResetSchema),
  AuthController.confirmPasswordReset,
);
router.post(
  "/account-deletion/request",
  codeRequestLimiter,
  validate(requestAccountDeletionSchema),
  AuthController.requestAccountDeletion,
);
router.post(
  "/account-deletion/confirm",
  codeAttemptLimiter,
  validate(confirmAccountDeletionSchema),
  AuthController.confirmAccountDeletion,
);
router.post("/logout", authenticate, AuthController.logout);
router.get("/me", authenticate, AuthController.me);

export default router;
