import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render } from '@testing-library/react';
import { AuthRedirectGuard } from './AuthRedirectGuard';
import { useAuthStore } from '@/stores/auth.store';

const mockReplace = vi.fn();
let mockSearchParams = new URLSearchParams();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace }),
  useSearchParams: () => mockSearchParams,
}));

describe('AuthRedirectGuard', () => {
  beforeEach(() => {
    mockReplace.mockReset();
    mockSearchParams = new URLSearchParams();
    useAuthStore.setState({ user: null });
  });

  it('does not redirect when unauthenticated', () => {
    render(<AuthRedirectGuard />);
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('redirects to /dashboard when authenticated', () => {
    useAuthStore.setState({
      user: { id: 'u1', email: 'test@example.com', full_name: 'Test', role: 'user' } as never,
    });
    render(<AuthRedirectGuard />);
    expect(mockReplace).toHaveBeenCalledWith('/dashboard');
  });

  it('redirects to safe redirect param when authenticated', () => {
    mockSearchParams = new URLSearchParams('redirect=/settings');
    useAuthStore.setState({
      user: { id: 'u1', email: 'test@example.com', full_name: 'Test', role: 'user' } as never,
    });
    render(<AuthRedirectGuard />);
    expect(mockReplace).toHaveBeenCalledWith('/settings');
  });
});
