'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuthStore } from '@/stores/auth.store';
import { getSafeRedirectUrl } from '@/lib/google-auth';

/**
 * Client-side guard for the (auth) route group:
 * redirects already-authenticated users (e.g. after background token refresh) to /dashboard or a safe redirect target.
 */
export function AuthRedirectGuard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    if (!user) {
      return;
    }
    const rawTarget = searchParams.get('redirect') || searchParams.get('from');
    const target = getSafeRedirectUrl(rawTarget, '/dashboard');
    router.replace(target);
  }, [user, searchParams, router]);

  return null;
}
