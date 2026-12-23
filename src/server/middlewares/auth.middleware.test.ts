import { describe, it, expect } from 'vitest';
import { NextRequest } from 'next/server';
import { handleAuthRouting } from './auth.middleware';
import { AUTH_COOKIE_NAME, REFRESH_COOKIE_NAME } from '../constants/auth.constant';

describe('handleAuthRouting Middleware', () => {
  it('returns null for public routes regardless of authentication', () => {
    const req = new NextRequest('http://localhost:3000/');
    const res = handleAuthRouting(req);
    expect(res).toBeNull();
  });

  it('returns null when accessing /login without auth cookie', () => {
    const req = new NextRequest('http://localhost:3000/login');
    const res = handleAuthRouting(req);
    expect(res).toBeNull();
  });

  it('redirects to /dashboard when accessing /login with valid auth cookie', () => {
    const req = new NextRequest('http://localhost:3000/login', {
      headers: {
        cookie: `${AUTH_COOKIE_NAME}=valid_access_jwt_token`,
      },
    });
    const res = handleAuthRouting(req);
    expect(res).not.toBeNull();
    expect(res?.status).toBe(307);
    expect(res?.headers.get('location')).toBe('http://localhost:3000/dashboard');
  });

  it('redirects to target query param when accessing /login with redirect param and valid auth cookie', () => {
    const req = new NextRequest('http://localhost:3000/login?redirect=%2Fsettings', {
      headers: {
        cookie: `${AUTH_COOKIE_NAME}=valid_access_jwt_token`,
      },
    });
    const res = handleAuthRouting(req);
    expect(res).not.toBeNull();
    expect(res?.status).toBe(307);
    expect(res?.headers.get('location')).toBe('http://localhost:3000/settings');
  });

  it('blocks external redirect query param and falls back to /dashboard', () => {
    const req = new NextRequest('http://localhost:3000/login?redirect=https%3A%2F%2Fevil.com', {
      headers: {
        cookie: `${AUTH_COOKIE_NAME}=valid_access_jwt_token`,
      },
    });
    const res = handleAuthRouting(req);
    expect(res?.status).toBe(307);
    expect(res?.headers.get('location')).toBe('http://localhost:3000/dashboard');
  });

  it('redirects from /register, /forgot-password, /reset-password, and /verify-email when authenticated or having refresh cookie', () => {
    for (const path of ['/register', '/forgot-password', '/reset-password', '/verify-email']) {
      const req = new NextRequest(`http://localhost:3000${path}`, {
        headers: {
          cookie: `${REFRESH_COOKIE_NAME}=valid_refresh_token`,
        },
      });
      const res = handleAuthRouting(req);
      expect(res).not.toBeNull();
      expect(res?.status).toBe(307);
      expect(res?.headers.get('location')).toBe('http://localhost:3000/dashboard');
    }
  });

  it('does not redirect /login/google/callback even when cookies exist', () => {
    const req = new NextRequest('http://localhost:3000/login/google/callback?code=abc&state=xyz', {
      headers: {
        cookie: `${AUTH_COOKIE_NAME}=valid_access_jwt_token`,
      },
    });
    expect(handleAuthRouting(req)).toBeNull();
  });
});
