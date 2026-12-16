'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/organisms/navbar';
import { Footer } from '@/components/organisms/footer';
import { UsageDashboard } from '@/components/organisms/usage-dashboard';
import { apiFetch } from '@/lib/api-client';
import { ApiResponse, UserProfileResponse } from '@/server/dtos';
import { useAuthStore } from '@/stores/auth.store';
import { useTranslation } from '@/locales';

export default function DashboardUsagePage() {
  const router = useRouter();
  const { t } = useTranslation();
  const [user, setUser] = useState<UserProfileResponse | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function verifyAuth() {
      try {
        const res = await apiFetch<ApiResponse<UserProfileResponse>>('/api/auth/me');
        if (!active) return;
        if (res.data) {
          setUser(res.data);
          useAuthStore.getState().setUser(res.data);
        }
      } catch {
        if (!active) return;
        router.push('/login');
      } finally {
        if (active) setAuthLoading(false);
      }
    }
    verifyAuth();
    return () => {
      active = false;
    };
  }, [router]);

  const handleLogout = useCallback(async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } finally {
      useAuthStore.getState().logout();
      router.push('/login');
    }
  }, [router]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="space-y-4 text-center">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium text-muted-foreground">
            {t('dashboard.loading.verifyingSession')}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div data-testid="dashboard-usage-page" className="min-h-screen bg-background text-foreground font-sans flex flex-col">
      <Navbar
        user={user ? { name: user.full_name || user.email, email: user.email } : null}
        onLogout={handleLogout}
        currentPath="/dashboard/usage"
      />
      <main className="flex-1 w-full">
        <UsageDashboard />
      </main>
      <Footer />
    </div>
  );
}
