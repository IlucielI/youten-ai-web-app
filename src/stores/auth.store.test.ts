import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { useAuthStore } from './auth.store';
import * as apiClient from '@/lib/api-client';
import { ResponseStatus, ResponseCode } from '@/server/constants';
import { UserProfileResponse } from '@/server/dtos/auth.dto';

describe('AuthStore', () => {
  beforeEach(() => {
    useAuthStore.getState().reset();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('initializes with default state', () => {
    const state = useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(state.isLoading).toBe(false);
    expect(state.isInitialized).toBe(false);
  });

  it('sets user successfully', () => {
    const mockUser: UserProfileResponse = {
      id: 'user-1',
      email: 'bayu@youten.ai',
      full_name: 'Bayu',
      status: 'active',
      role_id: 'role-1',
      role_code: 'PRO',
      role_name: 'Pro Member',
      permissions: ['recordings:*'],
      daily_quota: 9999,
      quota_used_today: 0,
      quota_remaining: 9999,
      email_verified: true,
      created_at: new Date().toISOString(),
    };

    useAuthStore.getState().setUser(mockUser);
    const state = useAuthStore.getState();
    expect(state.user).toEqual(mockUser);
    expect(state.isInitialized).toBe(true);
  });

  it('fetches user profile successfully from /api/auth/me', async () => {
    const mockUser: UserProfileResponse = {
      id: 'user-1',
      email: 'bayu@youten.ai',
      full_name: 'Bayu',
      status: 'active',
      role_id: 'role-1',
      role_code: 'PRO',
      role_name: 'Pro Member',
      permissions: ['recordings:*'],
      daily_quota: 9999,
      quota_used_today: 0,
      quota_remaining: 9999,
      email_verified: true,
      created_at: new Date().toISOString(),
    };

    vi.spyOn(apiClient, 'apiFetch').mockResolvedValueOnce({
      status: ResponseStatus.SUCCESS,
      code: ResponseCode.SUCCESS,
      message: 'OK',
      data: mockUser,
      timestamp: new Date().toISOString(),
    });

    const result = await useAuthStore.getState().fetchUser();

    expect(result).toEqual(mockUser);
    expect(useAuthStore.getState().user).toEqual(mockUser);
    expect(useAuthStore.getState().isLoading).toBe(false);
    expect(useAuthStore.getState().isInitialized).toBe(true);
  });

  it('handles error gracefully when /api/auth/me fails', async () => {
    vi.spyOn(apiClient, 'apiFetch').mockRejectedValueOnce(new Error('Unauthorized'));

    const result = await useAuthStore.getState().fetchUser();

    expect(result).toBeNull();
    expect(useAuthStore.getState().user).toBeNull();
    expect(useAuthStore.getState().isLoading).toBe(false);
    expect(useAuthStore.getState().isInitialized).toBe(true);
  });

  it('calls /api/auth/logout and clears user on logout', async () => {
    const spy = vi.spyOn(apiClient, 'apiFetch').mockResolvedValueOnce({
      status: ResponseStatus.SUCCESS,
      code: ResponseCode.SUCCESS,
      message: 'Logged out',
      timestamp: new Date().toISOString(),
    });

    useAuthStore.getState().setUser({
      id: 'user-1',
      email: 'bayu@youten.ai',
      full_name: 'Bayu',
      status: 'active',
      role_id: 'role-1',
      role_code: 'PRO',
      role_name: 'Pro Member',
      permissions: [],
      daily_quota: 10,
      quota_used_today: 0,
      quota_remaining: 10,
      email_verified: true,
      created_at: new Date().toISOString(),
    });

    await useAuthStore.getState().logout();

    expect(spy).toHaveBeenCalledWith('/api/auth/logout', { method: 'POST' });
    expect(useAuthStore.getState().user).toBeNull();
  });

  it('resets workspace store when switching to a different user', async () => {
    const { useWorkspaceStore } = await import('@/stores/workspace.store');
    useWorkspaceStore.setState({
      activeWorkspace: {
        id: 'ws-user-1',
        name: 'WS 1',
        slug: 'ws-1',
        owner_id: 'user-1',
        role: 'owner',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      isInitialized: true,
    });

    useAuthStore.getState().setUser({
      id: 'user-1',
      email: 'u1@youten.ai',
      full_name: 'User 1',
      status: 'active',
      role_id: 'role-1',
      role_code: 'PRO',
      role_name: 'Pro Member',
      permissions: [],
      daily_quota: 10,
      quota_used_today: 0,
      quota_remaining: 10,
      email_verified: true,
      created_at: new Date().toISOString(),
    });

    // Switch to user-2
    useAuthStore.getState().setUser({
      id: 'user-2',
      email: 'u2@youten.ai',
      full_name: 'User 2',
      status: 'active',
      role_id: 'role-1',
      role_code: 'PRO',
      role_name: 'Pro Member',
      permissions: [],
      daily_quota: 10,
      quota_used_today: 0,
      quota_remaining: 10,
      email_verified: true,
      created_at: new Date().toISOString(),
    });

    expect(useWorkspaceStore.getState().activeWorkspace).toBeNull();
    expect(useWorkspaceStore.getState().isInitialized).toBe(false);
  });

  it('deduplicates concurrent ensureAuthUser calls and caches initialized result until reset/logout', async () => {
    const mockUser: UserProfileResponse = {
      id: 'user-1',
      email: 'bayu@youten.ai',
      full_name: 'Bayu',
      status: 'active',
      role_id: 'role-1',
      role_code: 'PRO',
      role_name: 'Pro Member',
      permissions: ['recordings:*'],
      daily_quota: 9999,
      quota_used_today: 0,
      quota_remaining: 9999,
      email_verified: true,
      created_at: new Date().toISOString(),
    };

    const apiSpy = vi.spyOn(apiClient, 'apiFetch').mockResolvedValue({
      status: ResponseStatus.SUCCESS,
      code: ResponseCode.SUCCESS,
      message: 'OK',
      data: mockUser,
      timestamp: new Date().toISOString(),
    });

    // 5 concurrent callers should only trigger 1 /api/auth/me request
    const results = await Promise.all([
      useAuthStore.getState().ensureAuthUser(),
      useAuthStore.getState().ensureAuthUser(),
      useAuthStore.getState().ensureAuthUser(),
      useAuthStore.getState().ensureAuthUser(),
      useAuthStore.getState().ensureAuthUser(),
    ]);

    expect(apiSpy).toHaveBeenCalledTimes(1);
    expect(results.every((r) => r?.id === 'user-1')).toBe(true);

    // Subsequent call after initialization uses cached user without fetching
    const cached = await useAuthStore.getState().ensureAuthUser();
    expect(cached).toEqual(mockUser);
    expect(apiSpy).toHaveBeenCalledTimes(1);

    // Reset clears initialized state so next ensureAuthUser fetches again
    useAuthStore.getState().reset();
    await useAuthStore.getState().ensureAuthUser();
    expect(apiSpy).toHaveBeenCalledTimes(2);
  });

  it('guards in-flight ensureAuthUser against stale overwrite when logout() or reset() runs mid-flight', async () => {
    const mockUser: UserProfileResponse = {
      id: 'user-1',
      email: 'bayu@youten.ai',
      full_name: 'Bayu',
      status: 'active',
      role_id: 'role-1',
      role_code: 'PRO',
      role_name: 'Pro Member',
      permissions: ['recordings:*'],
      daily_quota: 9999,
      quota_used_today: 0,
      quota_remaining: 9999,
      email_verified: true,
      created_at: new Date().toISOString(),
    };

    let resolveMe!: (value: unknown) => void;
    vi.spyOn(apiClient, 'apiFetch').mockImplementation((url: string) => {
      if (url === '/api/auth/me') {
        return new Promise((resolve) => {
          resolveMe = resolve;
        }) as ReturnType<typeof apiClient.apiFetch>;
      }
      return Promise.resolve({
        status: ResponseStatus.SUCCESS,
        code: ResponseCode.SUCCESS,
        message: 'OK',
        timestamp: new Date().toISOString(),
      }) as ReturnType<typeof apiClient.apiFetch>;
    });

    const pendingEnsure = useAuthStore.getState().ensureAuthUser();
    await useAuthStore.getState().logout();

    expect(useAuthStore.getState().user).toBeNull();
    expect(useAuthStore.getState().isLoading).toBe(false);

    resolveMe({
      status: ResponseStatus.SUCCESS,
      code: ResponseCode.SUCCESS,
      message: 'OK',
      data: mockUser,
      timestamp: new Date().toISOString(),
    });
    const resultAfterLogout = await pendingEnsure;

    expect(resultAfterLogout).toBeNull();
    expect(useAuthStore.getState().user).toBeNull();
    expect(useAuthStore.getState().isLoading).toBe(false);

    // Also verify reset() mid-flight prevents stale overwrite
    useAuthStore.getState().reset();
    let resolveMeSecond!: (value: unknown) => void;
    vi.spyOn(apiClient, 'apiFetch').mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveMeSecond = resolve;
        }) as ReturnType<typeof apiClient.apiFetch>
    );

    const pendingSecond = useAuthStore.getState().ensureAuthUser();
    useAuthStore.getState().reset();

    resolveMeSecond({
      status: ResponseStatus.SUCCESS,
      code: ResponseCode.SUCCESS,
      message: 'OK',
      data: mockUser,
      timestamp: new Date().toISOString(),
    });
    await pendingSecond;

    expect(useAuthStore.getState().user).toBeNull();
    expect(useAuthStore.getState().isInitialized).toBe(false);
    expect(useAuthStore.getState().isLoading).toBe(false);
  });
});
