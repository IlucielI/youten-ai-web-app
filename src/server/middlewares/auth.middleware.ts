import { NextRequest, NextResponse } from 'next/server';
import { AUTH_COOKIE_NAME, REFRESH_COOKIE_NAME } from '../constants/auth.constant';
import { getSafeRedirectUrl } from '@/lib/google-auth';

const GUEST_ONLY_AUTH_PATHS = new Set([
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
]);

/**
 * Handles Route Protection and Redirection for Authentication:
 * - Redirects authenticated users (with access or refresh cookie) away from guest-only auth pages towards /dashboard
 */
export function handleAuthRouting(request: NextRequest): NextResponse | null {
  const { pathname, searchParams } = request.nextUrl;
  if (!GUEST_ONLY_AUTH_PATHS.has(pathname)) {
    return null;
  }

  const accessToken = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE_NAME)?.value;
  const isAuthenticated = Boolean(
    (accessToken && accessToken.trim().length > 0) ||
      (refreshToken && refreshToken.trim().length > 0)
  );

  if (!isAuthenticated) {
    return null;
  }

  const rawTarget = searchParams.get('redirect') || searchParams.get('from');
  const redirectTo = getSafeRedirectUrl(rawTarget, '/dashboard');
  return NextResponse.redirect(new URL(redirectTo, request.url));
}
