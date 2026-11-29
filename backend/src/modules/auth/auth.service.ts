import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { User, IUser } from "../users/user.model";
import { Customer } from "../customers/customer.model";
import { Driver } from "../drivers/driver.model";
import { UserRole, UserStatus } from "../../constants/roles";
import { DriverAvailabilityStatus, DriverOnlineStatus } from "../../constants/tripStatus";
import { env } from "../../config/env";
import { JwtPayload } from "../../middlewares/auth";
import { EmailService } from "./email.service";
import { Trip } from "../trips/trip.model";
import { TripLocation } from "../trips/tripLocation.model";
import { Rating } from "../ratings/rating.model";
import { Vehicle } from "../vehicles/vehicle.model";
import { Onboarding } from "../driver-onboarding/driver-onboarding.model";
import { logger } from "../../config/logger";

export interface RegisterDTO {
  name: string;
  email: string;
  phone: string;
  password: string;
  role?: UserRole;
  licenseNumber?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResponse {
  user: {
    id: string;
    name: string;
    email: string;
    phone: string;
    role: UserRole;
    status: UserStatus;
  };
  tokens: AuthTokens;
  profileId?: string;
}

export interface RegistrationResponse {
  user: AuthResponse["user"];
  requiresEmailVerification: boolean;
  profileId?: string;
  tokens?: AuthTokens;
}

type CodePurpose = "email-verification" | "password-reset" | "account-deletion";

export class AuthService {
  private static readonly CODE_TTL_MS = 10 * 60 * 1000;
  private static readonly MAX_CODE_ATTEMPTS = 5;

  private static generateTokens(user: IUser): AuthTokens {
    const payload: JwtPayload = {
      userId: user._id.toString(),
      role: user.role,
      email: user.email,
      tokenVersion: user.tokenVersion || 0,
    };

    const accessToken = jwt.sign(payload, env.JWT_ACCESS_SECRET, {
      expiresIn: env.JWT_ACCESS_EXPIRES_IN as any,
    });

    const refreshToken = jwt.sign(payload, env.JWT_REFRESH_SECRET, {
      expiresIn: env.JWT_REFRESH_EXPIRES_IN as any,
    });

    return { accessToken, refreshToken };
  }

  private static hashCode(userId: string, purpose: CodePurpose, code: string): string {
    return crypto
      .createHmac("sha256", env.JWT_ACCESS_SECRET)
      .update(`${userId}:${purpose}:${code}`)
      .digest("hex");
  }

  private static makeCode(user: IUser, purpose: CodePurpose): string {
    const code = crypto.randomInt(100000, 1000000).toString();
    const expiresAt = new Date(Date.now() + this.CODE_TTL_MS);
    const hash = this.hashCode(user._id.toString(), purpose, code);
    if (purpose === "email-verification") {
      user.emailVerificationCodeHash = hash;
      user.emailVerificationExpiresAt = expiresAt;
      user.emailVerificationAttempts = 0;
    } else if (purpose === "password-reset") {
      user.passwordResetCodeHash = hash;
      user.passwordResetExpiresAt = expiresAt;
      user.passwordResetAttempts = 0;
    } else {
      user.accountDeletionCodeHash = hash;
      user.accountDeletionExpiresAt = expiresAt;
      user.accountDeletionAttempts = 0;
    }
    return code;
  }

  private static async verifyCode(
    user: IUser,
    purpose: CodePurpose,
    code: string,
  ): Promise<boolean> {
    const challenge = purpose === "email-verification"
      ? {
          hash: user.emailVerificationCodeHash,
          expiresAt: user.emailVerificationExpiresAt,
          attempts: user.emailVerificationAttempts,
        }
      : purpose === "password-reset"
        ? {
            hash: user.passwordResetCodeHash,
            expiresAt: user.passwordResetExpiresAt,
            attempts: user.passwordResetAttempts,
          }
        : {
            hash: user.accountDeletionCodeHash,
            expiresAt: user.accountDeletionExpiresAt,
            attempts: user.accountDeletionAttempts,
          };

    if (!challenge.hash || !challenge.expiresAt ||
      challenge.expiresAt <= new Date() ||
      challenge.attempts >= this.MAX_CODE_ATTEMPTS) {
      return false;
    }

    const supplied = Buffer.from(this.hashCode(user._id.toString(), purpose, code));
    const stored = Buffer.from(challenge.hash);
    const isValid = supplied.length === stored.length &&
      crypto.timingSafeEqual(supplied, stored);

    if (!isValid) {
      if (purpose === "email-verification") {
        user.emailVerificationAttempts = challenge.attempts + 1;
        if (user.emailVerificationAttempts >= this.MAX_CODE_ATTEMPTS) {
          user.emailVerificationCodeHash = undefined;
          user.emailVerificationExpiresAt = undefined;
        }
      } else if (purpose === "password-reset") {
        user.passwordResetAttempts = challenge.attempts + 1;
        if (user.passwordResetAttempts >= this.MAX_CODE_ATTEMPTS) {
          user.passwordResetCodeHash = undefined;
          user.passwordResetExpiresAt = undefined;
        }
      } else {
        user.accountDeletionAttempts = challenge.attempts + 1;
        if (user.accountDeletionAttempts >= this.MAX_CODE_ATTEMPTS) {
          user.accountDeletionCodeHash = undefined;
          user.accountDeletionExpiresAt = undefined;
        }
      }
      await user.save();
    }
    return isValid;
  }

  private static clearCode(user: IUser, purpose: CodePurpose): void {
    if (purpose === "email-verification") {
      user.emailVerificationCodeHash = undefined;
      user.emailVerificationExpiresAt = undefined;
      user.emailVerificationAttempts = 0;
    } else if (purpose === "password-reset") {
      user.passwordResetCodeHash = undefined;
      user.passwordResetExpiresAt = undefined;
      user.passwordResetAttempts = 0;
    } else {
      user.accountDeletionCodeHash = undefined;
      user.accountDeletionExpiresAt = undefined;
      user.accountDeletionAttempts = 0;
    }
  }

  private static userSummary(user: IUser): AuthResponse["user"] {
    return {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      status: user.status,
    };
  }

  private static async sendSecurityNotice(
    userId: string,
    email: string,
    subject: string,
    message: string,
  ): Promise<void> {
    try {
      await EmailService.sendNotice(email, subject, message);
    } catch (error) {
      logger.error("Security notification email could not be sent", { userId, error });
    }
  }

  private static async profileIdFor(user: IUser): Promise<string | undefined> {
    if (user.role === UserRole.CUSTOMER) {
      const customer = await Customer.findOne({ userId: user._id });
      return customer?._id.toString();
    }
    if (user.role === UserRole.DRIVER) {
      const driver = await Driver.findOne({ userId: user._id });
      return driver?._id.toString();
    }
    return undefined;
  }

  private static async eraseServiceData(user: IUser): Promise<void> {
    const payload: JwtPayload = {
      userId: user._id.toString(),
      role: user.role,
      email: user.email,
      tokenVersion: user.tokenVersion || 0,
    };
    const token = jwt.sign(payload, env.JWT_ACCESS_SECRET, { expiresIn: "2m" });
    const headers = {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    };
    const services = [
      ...(user.role === UserRole.CUSTOMER
        ? [
            { name: "movers", url: env.MOVERS_API_URL },
            { name: "car-rentals", url: env.RENTALS_API_URL },
          ]
        : []),
      { name: "delivery", url: env.DELIVERY_API_URL },
    ];

    for (const service of services) {
      const baseUrl = service.url.replace(/\/+$/, "");
      let response: Response;
      try {
        response = await fetch(`${baseUrl}/account/deletion-check`, {
          method: "POST",
          headers,
          body: "{}",
          signal: AbortSignal.timeout(10000),
        });
      } catch {
        throw {
          statusCode: 503,
          message: `Account deletion is temporarily unavailable because the ${service.name} service could not be reached. Please try again later.`,
        };
      }

      const result = await response.json().catch(() => ({})) as {
        success?: boolean;
        message?: string;
      };
      if (!response.ok || result.success === false) {
        throw {
          statusCode: response.status === 409 ? 409 : 503,
          message: response.status === 409
            ? result.message || "Complete or cancel active bookings before deleting your account."
            : `Account deletion could not be confirmed by the ${service.name} service. Please try again later.`,
        };
      }
    }

    for (const service of services) {
      const baseUrl = service.url.replace(/\/+$/, "");
      let response: Response;
      try {
        response = await fetch(`${baseUrl}/account/data`, {
          method: "DELETE",
          headers,
          signal: AbortSignal.timeout(10000),
        });
      } catch {
        throw {
          statusCode: 503,
          message: `Account deletion is incomplete because the ${service.name} service could not be reached. Request deletion again to finish.`,
        };
      }

      const result = await response.json().catch(() => ({})) as {
        success?: boolean;
        message?: string;
      };
      if (!response.ok || result.success === false) {
        throw {
          statusCode: 503,
          message: `Account deletion is incomplete because the ${service.name} service did not confirm data removal. Request deletion again to finish.`,
        };
      }
    }
  }

  static async register(dto: RegisterDTO): Promise<RegistrationResponse> {
    const existingUser = await User.findOne({
      $or: [{ email: dto.email.toLowerCase() }, { phone: dto.phone }],
    });

    if (existingUser) {
      if (existingUser.email.toLowerCase() === dto.email.toLowerCase()) {
        throw { statusCode: 409, message: "Email is already registered" };
      }
      throw { statusCode: 409, message: "Phone number is already registered" };
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(dto.password, salt);

    const userRole = dto.role || UserRole.CUSTOMER;
    if (
      userRole !== UserRole.CUSTOMER &&
      userRole !== UserRole.DRIVER &&
      userRole !== UserRole.RENTAL_PARTNER &&
      userRole !== UserRole.MOVER_PARTNER
    ) {
      throw { statusCode: 403, message: "Operational accounts must be created by an administrator." };
    }

    const user = new User({
      name: dto.name,
      email: dto.email.toLowerCase(),
      phone: dto.phone,
      passwordHash,
      role: userRole,
      status: UserStatus.ACTIVE,
    });

    const requiresEmailVerification =
      userRole === UserRole.CUSTOMER || userRole === UserRole.DRIVER;
    let tokens: AuthTokens | undefined;
    let verificationCode: string | undefined;
    if (requiresEmailVerification) {
      user.emailVerified = false;
      verificationCode = this.makeCode(user, "email-verification");
    } else {
      tokens = this.generateTokens(user);
      user.refreshToken = tokens.refreshToken;
    }
    await user.save();

    let profileId: string | undefined;

    if (userRole === UserRole.CUSTOMER) {
      const customer = await Customer.create({ userId: user._id });
      profileId = customer._id.toString();
    } else if (userRole === UserRole.DRIVER) {
      const driver = await Driver.create({
        userId: user._id,
        licenseNumber: dto.licenseNumber || `LIC-${Date.now()}`,
        approvalStatus: "PENDING",
      });
      profileId = driver._id.toString();
    }

    if (verificationCode) {
      await EmailService.sendCode(
        user.email,
        "Verify your DEGO email",
        "email verification",
        verificationCode,
      );
    }

    return {
      user: this.userSummary(user),
      requiresEmailVerification,
      ...(profileId ? { profileId } : {}),
      ...(tokens ? { tokens } : {}),
    };
  }

  static async login(email: string, password: string): Promise<AuthResponse> {
    const user = await User.findOne({ email: email.toLowerCase() }).select(
      "+passwordHash",
    );
    if (!user) {
      throw { statusCode: 401, message: "Invalid email or password" };
    }

    if (user.status !== UserStatus.ACTIVE) {
      throw {
        statusCode: 403,
        message: "Your account is suspended or inactive",
      };
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      throw { statusCode: 401, message: "Invalid email or password" };
    }
    if (!user.emailVerified) {
      throw {
        statusCode: 403,
        message: "Verify your email address before signing in.",
      };
    }

    const tokens = this.generateTokens(user);
    user.refreshToken = tokens.refreshToken;
    await user.save();

    let profileId: string | undefined;
    if (user.role === UserRole.CUSTOMER) {
      const customer = await Customer.findOne({ userId: user._id });
      profileId = customer?._id.toString();
    } else if (user.role === UserRole.DRIVER) {
      const driver = await Driver.findOne({ userId: user._id });
      profileId = driver?._id.toString();
    }

    return { user: this.userSummary(user), tokens, profileId };
  }

  static async verifyEmail(email: string, code: string): Promise<AuthResponse> {
    const user = await User.findOne({ email: email.toLowerCase() }).select(
      "+emailVerificationCodeHash +emailVerificationExpiresAt +emailVerificationAttempts +refreshToken",
    );
    if (!user || user.emailVerified ||
      !(await this.verifyCode(user, "email-verification", code))) {
      throw { statusCode: 400, message: "The verification code is invalid or expired." };
    }

    user.emailVerified = true;
    this.clearCode(user, "email-verification");
    const tokens = this.generateTokens(user);
    user.refreshToken = tokens.refreshToken;
    await user.save();
    return {
      user: this.userSummary(user),
      tokens,
      profileId: await this.profileIdFor(user),
    };
  }

  static async resendEmailVerification(email: string): Promise<void> {
    const user = await User.findOne({
      email: email.toLowerCase(),
      emailVerified: false,
      status: UserStatus.ACTIVE,
      role: { $in: [UserRole.CUSTOMER, UserRole.DRIVER] },
    }).select("+emailVerificationCodeHash +emailVerificationExpiresAt +emailVerificationAttempts");
    if (!user) return;

    const code = this.makeCode(user, "email-verification");
    await user.save();
    await EmailService.sendCode(user.email, "Verify your DEGO email", "email verification", code);
  }

  static async requestPasswordReset(email: string): Promise<void> {
    const user = await User.findOne({
      email: email.toLowerCase(),
      status: UserStatus.ACTIVE,
    }).select("+passwordResetCodeHash +passwordResetExpiresAt +passwordResetAttempts");
    if (!user) return;

    const code = this.makeCode(user, "password-reset");
    await user.save();
    await EmailService.sendCode(user.email, "Reset your DEGO password", "password reset", code);
  }

  static async resetPassword(email: string, code: string, password: string): Promise<void> {
    const user = await User.findOne({
      email: email.toLowerCase(),
      status: UserStatus.ACTIVE,
    }).select(
      "+passwordHash +refreshToken +passwordResetCodeHash +passwordResetExpiresAt +passwordResetAttempts",
    );
    if (!user || !(await this.verifyCode(user, "password-reset", code))) {
      throw { statusCode: 400, message: "The reset code is invalid or expired." };
    }

    user.passwordHash = await bcrypt.hash(password, 10);
    user.emailVerified = true;
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    user.refreshToken = undefined;
    this.clearCode(user, "password-reset");
    await user.save();
    await this.sendSecurityNotice(
      user._id.toString(),
      user.email,
      "Your DEGO password was changed",
      "Your DEGO password was successfully changed. If you did not make this change, contact DEGO support immediately.",
    );
  }

  static async requestAccountDeletion(email: string): Promise<void> {
    const user = await User.findOne({
      email: email.toLowerCase(),
      status: UserStatus.ACTIVE,
      role: { $in: [UserRole.CUSTOMER, UserRole.DRIVER] },
    }).select("+accountDeletionCodeHash +accountDeletionExpiresAt +accountDeletionAttempts");
    if (!user) return;

    const code = this.makeCode(user, "account-deletion");
    await user.save();
    await EmailService.sendCode(user.email, "Confirm DEGO account deletion", "account deletion", code);
  }

  static async confirmAccountDeletion(email: string, code: string): Promise<void> {
    const user = await User.findOne({
      email: email.toLowerCase(),
      status: UserStatus.ACTIVE,
      role: { $in: [UserRole.CUSTOMER, UserRole.DRIVER] },
    }).select(
      "+passwordHash +refreshToken +emailVerificationCodeHash +emailVerificationExpiresAt +emailVerificationAttempts +passwordResetCodeHash +passwordResetExpiresAt +passwordResetAttempts +accountDeletionCodeHash +accountDeletionExpiresAt +accountDeletionAttempts",
    );
    if (!user || !(await this.verifyCode(user, "account-deletion", code))) {
      throw { statusCode: 400, message: "The deletion code is invalid or expired." };
    }
    await this.deleteAccount(user);
  }

  private static async deleteAccount(user: IUser): Promise<void> {
    const formerEmail = user.email;
    const customer = user.role === UserRole.CUSTOMER
      ? await Customer.findOne({ userId: user._id })
      : null;
    const driver = user.role === UserRole.DRIVER
      ? await Driver.findOne({ userId: user._id })
      : null;
    const tripCriteria = [
      ...(customer ? [{ customerId: customer._id }] : []),
      ...(driver ? [{ driverId: driver._id }] : []),
    ];
    const tripIds = tripCriteria.length
      ? (await Trip.find({ $or: tripCriteria }).select("_id")).map((trip) => trip._id)
      : [];
    const activeTrip = tripCriteria.length
      ? await Trip.exists({
          $and: [
            { $or: tripCriteria },
            {
              status: {
                $in: [
                  "REQUESTED",
                  "SEARCHING_DRIVER",
                  "DRIVER_ASSIGNED",
                  "DRIVER_ACCEPTED",
                  "DRIVER_ARRIVED",
                  "TRIP_STARTED",
                  "PAYMENT_PENDING",
                ],
              },
            },
          ],
        })
      : null;
    if (activeTrip) {
      throw {
        statusCode: 409,
        message: "Complete or cancel active trips before deleting this account.",
      };
    }

    await this.eraseServiceData(user);

    if (tripIds.length) {
      await TripLocation.deleteMany({ tripId: { $in: tripIds } });
      await Rating.updateMany(
        { tripId: { $in: tripIds } },
        { $unset: { comment: 1 } },
      );
      await Trip.updateMany(
        { _id: { $in: tripIds } },
        {
          $set: {
            "pickup.address": "Removed",
            "pickup.location.coordinates": [0, 0],
            "destination.address": "Removed",
            "destination.location.coordinates": [0, 0],
          },
          $unset: {
            cancelledBy: 1,
            "ratings.customerComment": 1,
          },
        },
      );
    }

    if (customer) {
      customer.savedPlaces = [];
      customer.trustedContacts = [];
      await customer.save();
    }

    if (driver) {
      const onboarding = await Onboarding.findOne({ driverId: driver._id });
      if (onboarding) {
        const filenames = Object.values(onboarding.documents || {})
          .filter((filename): filename is string =>
            typeof filename === "string" &&
            /^[0-9a-f-]{36}\.(jpg|png|webp|pdf)$/i.test(filename),
          );
        for (const filename of filenames) {
          try {
            await fs.unlink(path.resolve(env.UPLOAD_DIR, filename));
          } catch (error) {
            if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
          }
        }
        await Onboarding.deleteOne({ _id: onboarding._id });
      }

      const vehicles = await Vehicle.find({ driverId: driver._id }).select("_id");
      if (vehicles.length) {
        await Trip.updateMany(
          { vehicleId: { $in: vehicles.map((vehicle) => vehicle._id) } },
          { $unset: { vehicleId: 1 } },
        );
        await Vehicle.deleteMany({ _id: { $in: vehicles.map((vehicle) => vehicle._id) } });
      }

      driver.licenseNumber = `REMOVED-${driver._id.toString()}`;
      driver.onlineStatus = DriverOnlineStatus.OFFLINE;
      driver.availabilityStatus = DriverAvailabilityStatus.AVAILABLE;
      driver.currentLocation.coordinates = [0, 0];
      driver.activeVehicleId = undefined;
      driver.lastLocationUpdate = undefined;
      await driver.save();
    }

    user.name = "Deleted user";
    user.email = `deleted-${user._id.toString()}@deleted.invalid`;
    user.phone = `deleted-${user._id.toString()}`;
    user.passwordHash = await bcrypt.hash(crypto.randomBytes(32).toString("hex"), 10);
    user.status = UserStatus.INACTIVE;
    user.emailVerified = false;
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    user.profile = undefined;
    user.saved_places = [];
    user.trusted_contacts = [];
    user.refreshToken = undefined;
    this.clearCode(user, "email-verification");
    this.clearCode(user, "password-reset");
    this.clearCode(user, "account-deletion");
    await user.save();
    await this.sendSecurityNotice(
      user._id.toString(),
      formerEmail,
      "Your DEGO account was deleted",
      "Your DEGO account deletion request was completed. Some records may be retained in anonymized form where required for legal, payment, safety, or fraud-prevention purposes.",
    );
  }

  static async refreshToken(refreshToken: string): Promise<AuthTokens> {
    try {
      const decoded = jwt.verify(
        refreshToken,
        env.JWT_REFRESH_SECRET,
      ) as JwtPayload;
      const user = await User.findById(decoded.userId).select("+refreshToken");

      if (!user || user.refreshToken !== refreshToken) {
        throw { statusCode: 401, message: "Invalid refresh token" };
      }

      if (user.status !== UserStatus.ACTIVE) {
        throw { statusCode: 403, message: "Account is not active" };
      }

      const tokens = this.generateTokens(user);
      user.refreshToken = tokens.refreshToken;
      await user.save();

      return tokens;
    } catch (error: any) {
      throw { statusCode: 401, message: "Invalid or expired refresh token" };
    }
  }

  static async logout(userId: string): Promise<void> {
    await User.findByIdAndUpdate(userId, {
      $unset: { refreshToken: 1 },
      $inc: { tokenVersion: 1 },
    });
  }
}
