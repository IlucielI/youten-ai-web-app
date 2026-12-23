import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import GoogleCallbackPage from './page';
import * as apiClient from '@/lib/api-client';
import * as claimLib from '@/lib/claim';
import { ResponseStatus, ResponseCode } from '@/server/constants';
import { useAuthStore } from '@/stores/auth.store';
import { useLocaleStore } from '@/stores/locale.store';

const mockReplace = vi.fn();
let mockParams = new URLSearchParams();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    replace: mockReplace,
    push: vi.fn(),
  }),
  useSearchParams: () => mockParams,
}));

describe('GoogleCallbackPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.getState().reset();
    useLocaleStore.setState({ locale: 'en' });
    window.sessionStorage.clear();
    mockParams = new URLSearchParams();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders error card with Back to Login link when ?error=access_denied is present', async () => {
    mockParams = new URLSearchParams('error=access_denied');

    render(<GoogleCallbackPage />);

    expect(await screen.findByTestId('google-callback-error-card')).toBeInTheDocument();
    expect(screen.getByTestId('google-callback-error-alert')).toHaveTextContent(
      'Google sign-in was cancelled or denied.'
    );
    expect(screen.getByTestId('google-callback-back-to-login')).toHaveAttribute('href', '/login');
  });

  it('renders error card when code or state is missing', async () => {
    mockParams = new URLSearchParams('code=abc');

    render(<GoogleCallbackPage />);

    expect(await screen.findByTestId('google-callback-error-card')).toBeInTheDocument();
    expect(screen.getByTestId('google-callback-error-alert')).toHaveTextContent(
      'Missing authorization code or state from Google.'
    );
  });

  it('completes OAuth callback, syncs auth store, claims recording, and redirects', async () => {
    mockParams = new URLSearchParams('code=auth-code-1&state=state-1');
    window.sessionStorage.setItem('youten_google_auth_claim', 'rec-99');
    window.sessionStorage.setItem('youten_google_auth_redirect', '/settings');

    const apiSpy = vi.spyOn(apiClient, 'apiFetch').mockResolvedValueOnce({
      status: ResponseStatus.SUCCESS,
      code: ResponseCode.SUCCESS,
      message: 'OK',
      data: {
        access_token: 'acc-1',
        refresh_token: 'ref-1',
        token_type: 'Bearer',
        expires_in: 900,
        refresh_expires_in: 604800,
        user: {
          id: 'user-google-1',
          email: 'google@example.com',
          full_name: 'Google User',
          status: 'ACTIVE',
          daily_quota: 5,
          email_verified: true,
          has_password: false,
          google_linked: true,
          created_at: new Date().toISOString(),
        },
      },
      timestamp: new Date().toISOString(),
    });

    vi.spyOn(claimLib, 'claimGuestRecordings').mockResolvedValueOnce({
      claimedCount: 0,
      recordingIds: [],
    });
    const claimSingleSpy = vi.spyOn(claimLib, 'claimSingleRecording').mockResolvedValueOnce(true);

    render(<GoogleCallbackPage />);

    await waitFor(() => {
      expect(apiSpy).toHaveBeenCalledWith(
        '/api/auth/google/callback',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ code: 'auth-code-1', state: 'state-1', anon_token: undefined }),
        })
      );
      expect(useAuthStore.getState().user?.email).toBe('google@example.com');
      expect(claimSingleSpy).toHaveBeenCalledWith('rec-99');
      expect(mockReplace).toHaveBeenCalledWith('/recordings/rec-99');
    });
  });

  it('validates redirect path and falls back to /dashboard for unsafe external URLs', async () => {
    mockParams = new URLSearchParams('code=auth-code-2&state=state-2');
    window.sessionStorage.setItem('youten_google_auth_redirect', '//evil.com/phish');

    vi.spyOn(apiClient, 'apiFetch').mockResolvedValueOnce({
      status: ResponseStatus.SUCCESS,
      code: ResponseCode.SUCCESS,
      message: 'OK',
      data: {
        access_token: 'acc-2',
        refresh_token: 'ref-2',
        token_type: 'Bearer',
        expires_in: 900,
        refresh_expires_in: 604800,
        user: {
          id: 'user-google-2',
          email: 'google2@example.com',
          full_name: 'Google User 2',
          status: 'ACTIVE',
          daily_quota: 5,
          email_verified: true,
          created_at: new Date().toISOString(),
        },
      },
      timestamp: new Date().toISOString(),
    });

    vi.spyOn(claimLib, 'claimGuestRecordings').mockResolvedValueOnce({
      claimedCount: 0,
      recordingIds: [],
    });

    render(<GoogleCallbackPage />);

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/dashboard');
    });
  });
});
