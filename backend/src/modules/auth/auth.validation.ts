import { z } from "zod";
import { UserRole } from "../../constants/roles";

export const registerSchema = z.object({
  body: z.object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    email: z.string().email("Invalid email address"),
    phone: z.string().min(7, "Phone number must be at least 7 digits"),
    password: z.string().min(6, "Password must be at least 6 characters"),
    role: z.enum([UserRole.CUSTOMER, UserRole.DRIVER, UserRole.RENTAL_PARTNER, UserRole.MOVER_PARTNER]).optional().default(UserRole.CUSTOMER),
    // Optional driver registration fields
    licenseNumber: z.string().optional(),
  }),
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string().email("Invalid email address"),
    password: z.string().min(1, "Password is required"),
  }),
});

export const refreshTokenSchema = z.object({
  body: z.object({
    refreshToken: z.string().min(1, "Refresh token is required"),
  }),
});

const emailCodeSchema = z.object({
  email: z.string().email("Invalid email address").transform((value) => value.toLowerCase()),
  code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code"),
});

export const verifyEmailSchema = z.object({ body: emailCodeSchema });
export const resendEmailVerificationSchema = z.object({
  body: z.object({
    email: z.string().email("Invalid email address").transform((value) => value.toLowerCase()),
  }),
});
export const requestPasswordResetSchema = resendEmailVerificationSchema;
export const confirmPasswordResetSchema = z.object({
  body: emailCodeSchema.extend({
    password: z.string().min(8, "Password must be at least 8 characters"),
  }),
});
export const requestAccountDeletionSchema = resendEmailVerificationSchema;
export const confirmAccountDeletionSchema = z.object({ body: emailCodeSchema });
