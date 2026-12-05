import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

export const env = {
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: parseInt(process.env.PORT || "5000", 10),
  MONGODB_URI: process.env.MONGODB_URI || "mongodb://localhost:27017/2go_dev",
  JWT_ACCESS_SECRET:
    process.env.JWT_ACCESS_SECRET ||
    "2go_fallback_access_secret_key_32chars_min",
  JWT_REFRESH_SECRET:
    process.env.JWT_REFRESH_SECRET ||
    "2go_fallback_refresh_secret_key_32chars_min",
  JWT_ACCESS_EXPIRES_IN: process.env.JWT_ACCESS_EXPIRES_IN || "48h",
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || "7d",
  CORS_ORIGIN: (process.env.CORS_ORIGIN || "*")
    .split(",")
    .map((origin) => origin.trim()),
  CORS_ALLOW_ALL:
    (process.env.CORS_ALLOW_ALL || "true").toLowerCase() !== "false",
  LOG_LEVEL: process.env.LOG_LEVEL || "info",
  DISPATCH_OFFER_TIMEOUT_SECONDS: parseInt(
    process.env.DISPATCH_OFFER_TIMEOUT_SECONDS || "15",
    10,
  ),
  DISPATCH_SEARCH_RADIUS_KM: parseFloat(
    process.env.DISPATCH_SEARCH_RADIUS_KM || "10",
  ),
  UPLOAD_DIR: process.env.UPLOAD_DIR || path.resolve(process.cwd(), "uploads"),
  EMAIL_PROVIDER: (process.env.EMAIL_PROVIDER || "mailtrap").toLowerCase(),
  MAILTRAP_API_TOKEN: process.env.MAILTRAP_API_TOKEN || "",
  MAILTRAP_SANDBOX: (process.env.MAILTRAP_SANDBOX || "true").toLowerCase() === "true",
  MAILTRAP_SANDBOX_ID: parseInt(process.env.MAILTRAP_SANDBOX_ID || "5074730", 10),
  EMAIL_VERIFICATION_URL: process.env.EMAIL_VERIFICATION_URL || "",
  EMAIL_FROM: process.env.EMAIL_FROM || "",
  EMAIL_FROM_NAME: process.env.EMAIL_FROM_NAME || "DEGO Mobility",
  SMTP_HOST: process.env.SMTP_HOST || "smtp.gmail.com",
  SMTP_PORT: parseInt(process.env.SMTP_PORT || "465", 10),
  SMTP_SECURE: (process.env.SMTP_SECURE || "true").toLowerCase() === "true",
  SMTP_USER: process.env.SMTP_USER || "",
  SMTP_APP_PASSWORD: process.env.SMTP_APP_PASSWORD || "",
  MOVERS_API_URL:
    process.env.MOVERS_API_URL || "http://localhost:5101/api/v1/movers",
  RENTALS_API_URL:
    process.env.RENTALS_API_URL || "http://localhost:5103/api/v1/car-rentals",
  DELIVERY_API_URL:
    process.env.DELIVERY_API_URL || "http://localhost:5104/api/v1/delivery",
};
