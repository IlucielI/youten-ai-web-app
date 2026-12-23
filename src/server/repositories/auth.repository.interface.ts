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

export interface IAuthRepository {
  anonToken(): Promise<ApiResponse<AnonTokenResponse>>;
  getGatewayAnonToken(): Promise<string>;
  register(payload: RegisterRequest): Promise<ApiResponse<AuthResponse>>;
  login(payload: LoginRequest): Promise<ApiResponse<AuthResponse>>;
  refreshToken(payload: RefreshTokenRequest): Promise<ApiResponse<AuthResponse>>;
  logout(payload: LogoutRequest): Promise<BaseResponse>;
  forgotPassword(payload: ForgotPasswordRequest): Promise<BaseResponse>;
  resetPassword(payload: ResetPasswordRequest): Promise<BaseResponse>;
  verifyEmail(payload: VerifyEmailRequest): Promise<ApiResponse<AuthResponse>>;
  resendVerification(payload: ResendVerificationRequest): Promise<BaseResponse>;
  getMe(): Promise<ApiResponse<UserProfileResponse>>;
  updateProfile(payload: UpdateProfileRequest): Promise<ApiResponse<UserResponse>>;
  changePassword(payload: ChangePasswordRequest): Promise<BaseResponse>;
  getGoogleAuthUrl(): Promise<ApiResponse<GoogleAuthUrlResponse>>;
  googleAuthCallback(payload: GoogleAuthCallbackRequest): Promise<ApiResponse<AuthResponse>>;
  setPassword(payload: SetPasswordRequest, accessToken?: string): Promise<BaseResponse>;
}
