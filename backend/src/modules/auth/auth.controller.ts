import { Request, Response, NextFunction } from 'express';
import { AuthService } from './auth.service';
import { ApiResponse } from '../../utils/apiResponse';
import { AuthRequest } from '../../middlewares/auth';

export class AuthController {
  static async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await AuthService.register(req.body);
      ApiResponse.created(res, result, 'User registered successfully');
    } catch (error) {
      next(error);
    }
  }

  static async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, password } = req.body;
      const result = await AuthService.login(email, password);
      ApiResponse.success(res, result, 'Login successful');
    } catch (error) {
      next(error);
    }
  }

  static async verifyEmail(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, code } = req.body;
      const result = await AuthService.verifyEmail(email, code);
      ApiResponse.success(res, result, "Email verified successfully");
    } catch (error) {
      next(error);
    }
  }

  static async resendEmailVerification(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await AuthService.resendEmailVerification(req.body.email);
      ApiResponse.success(
        res,
        null,
        "If the account needs verification, a code has been sent.",
      );
    } catch (error) {
      next(error);
    }
  }

  static async requestPasswordReset(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await AuthService.requestPasswordReset(req.body.email);
      ApiResponse.success(
        res,
        null,
        "If an account exists for that email, a reset code has been sent.",
      );
    } catch (error) {
      next(error);
    }
  }

  static async confirmPasswordReset(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, code, password } = req.body;
      await AuthService.resetPassword(email, code, password);
      ApiResponse.success(res, null, "Password reset successfully. Please sign in.");
    } catch (error) {
      next(error);
    }
  }

  static async requestAccountDeletion(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await AuthService.requestAccountDeletion(req.body.email);
      ApiResponse.success(
        res,
        null,
        "If an eligible account exists, a deletion code has been sent.",
      );
    } catch (error) {
      next(error);
    }
  }

  static async confirmAccountDeletion(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, code } = req.body;
      await AuthService.confirmAccountDeletion(email, code);
      ApiResponse.success(
        res,
        null,
        "The account has been deactivated and identifying ride data removed.",
      );
    } catch (error) {
      next(error);
    }
  }

  static async refresh(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { refreshToken } = req.body;
      const tokens = await AuthService.refreshToken(refreshToken);
      ApiResponse.success(res, tokens, 'Token refreshed successfully');
    } catch (error) {
      next(error);
    }
  }

  static async logout(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (req.userId) {
        await AuthService.logout(req.userId);
      }
      ApiResponse.success(res, null, 'Logged out successfully');
    } catch (error) {
      next(error);
    }
  }

  static async me(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      ApiResponse.success(res, {
        user: {
          id: req.user?._id,
          name: req.user?.name,
          email: req.user?.email,
          phone: req.user?.phone,
          role: req.user?.role,
          status: req.user?.status,
        },
      });
    } catch (error) {
      next(error);
    }
  }
}
