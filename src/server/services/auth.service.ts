import { IAuthService } from './auth.service.interface';
import { IAuthRepository } from '../repositories/auth.repository.interface';
import { authRepository as defaultAuthRepository } from '../repositories/auth.repository';
import {
  RegisterRequest,
  LoginRequest,
  RefreshTokenRequest,
  LogoutRequest,
  ForgotPasswordRequest,
  ResetPasswordRequest,
  VerifyEmailRequest,
  ResendVerificationRequest,
  UpdateProfileRequest,
  ChangePasswordRequest,
  AuthResponse,
  UserProfileResponse,
  UserResponse,
  AnonTokenResponse,
  GoogleAuthUrlResponse,
  GoogleAuthCallbackRequest,
  SetPasswordRequest,
} from '../dtos';
import { ApiResponse, BaseResponse } from '../dtos/response.dto';

export class AuthService implements IAuthService {
  constructor(
    private readonly authRepo: IAuthRepository = defaultAuthRepository
  ) {}

  async anonToken(): Promise<ApiResponse<AnonTokenResponse>> {
    return this.authRepo.anonToken();
  }

  async register(payload: RegisterRequest): Promise<ApiResponse<AuthResponse>> {
    return this.authRepo.register(payload);
  }

  async login(payload: LoginRequest): Promise<ApiResponse<AuthResponse>> {
    return this.authRepo.login(payload);
  }

  async refreshToken(payload: RefreshTokenRequest): Promise<ApiResponse<AuthResponse>> {
    return this.authRepo.refreshToken(payload);
  }

  async logout(payload: LogoutRequest): Promise<BaseResponse> {
    return this.authRepo.logout(payload);
  }

  async forgotPassword(payload: ForgotPasswordRequest): Promise<BaseResponse> {
    return this.authRepo.forgotPassword(payload);
  }

  async resetPassword(payload: ResetPasswordRequest): Promise<BaseResponse> {
    return this.authRepo.resetPassword(payload);
  }

  async verifyEmail(payload: VerifyEmailRequest): Promise<ApiResponse<AuthResponse>> {
    return this.authRepo.verifyEmail(payload);
  }

  async resendVerification(payload: ResendVerificationRequest): Promise<BaseResponse> {
    return this.authRepo.resendVerification(payload);
  }

  async getMe(): Promise<ApiResponse<UserProfileResponse>> {
    return this.authRepo.getMe();
  }

  async updateProfile(payload: UpdateProfileRequest): Promise<ApiResponse<UserResponse>> {
    return this.authRepo.updateProfile(payload);
  }

  async changePassword(payload: ChangePasswordRequest): Promise<BaseResponse> {
    return this.authRepo.changePassword(payload);
  }

  async getGoogleAuthUrl(): Promise<ApiResponse<GoogleAuthUrlResponse>> {
    return this.authRepo.getGoogleAuthUrl();
  }

  async googleAuthCallback(payload: GoogleAuthCallbackRequest): Promise<ApiResponse<AuthResponse>> {
    return this.authRepo.googleAuthCallback(payload);
  }

  async setPassword(payload: SetPasswordRequest, accessToken?: string): Promise<BaseResponse> {
    return this.authRepo.setPassword(payload, accessToken);
  }
}

/**
 * Colocated singleton instance for AuthService.
 */
export const authService: IAuthService = new AuthService();
