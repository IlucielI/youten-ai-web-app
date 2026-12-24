import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { apiFetch } from '@/lib/api-client';
import { ApiResponse } from '@/server/dtos/response.dto';
import { UserProfileResponse } from '@/server/dtos/auth.dto';
import { useWorkspaceStore } from '@/stores/workspace.store';

export interface AuthState {
  user: UserProfileResponse | null;
  isLoading: boolean;
  isInitialized: boolean;
}

export interface AuthActions {
  fetchUser: () => Promise<UserProfileResponse | null>;
  ensureAuthUser: () => Promise<UserProfileResponse | null>;
  setUser: (user: UserProfileResponse | null) => void;
  logout: () => Promise<void>;
  reset: () => void;
}

export type AuthStore = AuthState & AuthActions;

const initialAuthState: AuthState = {
  user: null,
  isLoading: false,
  isInitialized: false,
};

let inFlightAuthRequest: Promise<UserProfileResponse | null> | null = null;
let authEpoch = 0;

export const useAuthStore = create<AuthStore>()(
  devtools(
    (set, get) => ({
      ...initialAuthState,
      fetchUser: async () => {
        if (inFlightAuthRequest) {
          return inFlightAuthRequest;
        }

        const epoch = authEpoch;
        set({ isLoading: true }, false, 'auth/fetchUserStart');
        const prevUserId = get().user?.id;

        inFlightAuthRequest = (async () => {
          try {
            const res = await apiFetch<ApiResponse<UserProfileResponse>>('/api/auth/me');
            if (epoch !== authEpoch) {
              return get().user;
            }
            if (res && (res.status === 'success' || (res.status as string) === 'SUCCESS') && res.data) {
              if (prevUserId && prevUserId !== res.data.id) {
                useWorkspaceStore.getState().reset();
              }
              set({ user: res.data, isLoading: false, isInitialized: true }, false, 'auth/fetchUserSuccess');
              return res.data;
            }
            useWorkspaceStore.getState().reset();
            set({ user: null, isLoading: false, isInitialized: true }, false, 'auth/fetchUserEmpty');
            return null;
          } catch {
            if (epoch !== authEpoch) {
              return get().user;
            }
            useWorkspaceStore.getState().reset();
            set({ user: null, isLoading: false, isInitialized: true }, false, 'auth/fetchUserError');
            return null;
          } finally {
            if (epoch === authEpoch) {
              inFlightAuthRequest = null;
            }
          }
        })();

        return inFlightAuthRequest;
      },
      ensureAuthUser: async () => {
        const { isInitialized, user, fetchUser } = get();
        if (isInitialized) {
          return user;
        }
        if (inFlightAuthRequest) {
          return inFlightAuthRequest;
        }
        return fetchUser();
      },
      setUser: (user) => {
        authEpoch += 1;
        inFlightAuthRequest = null;
        const prevUserId = get().user?.id;
        if (prevUserId && (!user || prevUserId !== user.id)) {
          useWorkspaceStore.getState().reset();
        }
        set({ user, isInitialized: true }, false, 'auth/setUser');
      },
      logout: async () => {
        authEpoch += 1;
        inFlightAuthRequest = null;
        try {
          await apiFetch('/api/auth/logout', { method: 'POST' });
        } catch {
          // ignore logout network errors
        } finally {
          inFlightAuthRequest = null;
          useWorkspaceStore.getState().reset();
          set({ user: null, isLoading: false, isInitialized: true }, false, 'auth/logout');
        }
      },
      reset: () => {
        authEpoch += 1;
        inFlightAuthRequest = null;
        useWorkspaceStore.getState().reset();
        set(initialAuthState, false, 'auth/reset');
      },
    }),
    { name: 'AuthStore' }
  )
);
