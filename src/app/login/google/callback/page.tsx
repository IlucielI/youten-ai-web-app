'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertCircle, ArrowLeft, Loader2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/atoms/card';
import { Alert, AlertDescription } from '@/components/atoms/alert';
import { YoutenLogo } from '@/components/atoms/youten-logo';
import { apiFetch } from '@/lib/api-client';
import { claimGuestRecordings, claimSingleRecording } from '@/lib/claim';
import { consumeGoogleAuthContext, getSafeRedirectUrl } from '@/lib/google-auth';
import { useTokenStore } from '@/stores/token.store';
import { useAuthStore } from '@/stores/auth.store';
import { ApiResponse } from '@/server/dtos/response.dto';
import { AuthResponse, UserProfileResponse } from '@/server/dtos/auth.dto';
import { useTranslation } from '@/locales';

function GoogleCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useTranslation();
  const hasTriggeredRef = useRef(false);

  const errorParam = searchParams.get('error');
  const codeParam = searchParams.get('code');
  const stateParam = searchParams.get('state');

  const initialError = errorParam
    ? errorParam === 'access_denied'
      ? t('auth.google.callbackDenied')
      : errorParam
    : !codeParam || !stateParam
    ? t('auth.google.callbackMissingParams')
    : null;

  const [errorMessage, setErrorMessage] = useState<string | null>(initialError);

  useEffect(() => {
    if (initialError || !codeParam || !stateParam) {
      consumeGoogleAuthContext();
      return;
    }
    if (hasTriggeredRef.current) {
      return;
    }
    hasTriggeredRef.current = true;

    const completeGoogleAuth = async () => {
      try {
        const anonToken = useTokenStore.getState().getAnonToken();
        const response = await apiFetch<ApiResponse<AuthResponse>>('/api/auth/google/callback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            code: codeParam,
            state: stateParam,
            anon_token: anonToken,
          }),
        });

        if (!response || response.status !== 'success' || !response.data) {
          throw new Error(response?.message || t('auth.google.callbackGenericError'));
        }

        useTokenStore.getState().clearAnonSession();
        if (response.data.user) {
          useAuthStore
            .getState()
            .setUser(response.data.user as unknown as UserProfileResponse);
        }

        await claimGuestRecordings();
        const { redirect, claim } = consumeGoogleAuthContext();

        if (claim) {
          await claimSingleRecording(claim);
          router.replace(`/recordings/${encodeURIComponent(claim)}`);
          return;
        }

        const safeDestination = getSafeRedirectUrl(redirect, '/dashboard');
        router.replace(safeDestination);
      } catch (err) {
        consumeGoogleAuthContext();
        const message =
          err instanceof Error && err.message
            ? err.message
            : t('auth.google.callbackGenericError');
        setErrorMessage(message);
      }
    };

    void completeGoogleAuth();
  }, [codeParam, initialError, router, stateParam, t]);

  if (errorMessage) {
    return (
      <Card
        className="w-full max-w-[480px] border border-slate-200/90 dark:border-slate-800 shadow-2xl shadow-slate-900/5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-3xl p-6 sm:p-10"
        data-testid="google-callback-error-card"
      >
        <CardHeader className="p-0 space-y-2 pb-6 text-center flex flex-col items-center">
          <div className="w-14 h-14 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200/70 dark:border-red-800/60 flex items-center justify-center mb-2 text-red-600 dark:text-red-400">
            <AlertCircle className="w-7 h-7" />
          </div>
          <CardTitle className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {t('auth.google.callbackErrorTitle')}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0 space-y-6">
          <Alert variant="destructive" className="py-3 px-4 rounded-xl" data-testid="google-callback-error-alert">
            <AlertDescription className="text-xs sm:text-sm font-medium">
              {errorMessage}
            </AlertDescription>
          </Alert>
          <Link
            href="/login"
            data-testid="google-callback-back-to-login"
            className="inline-flex items-center justify-center w-full h-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-lg shadow-blue-600/20 transition-all gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t('auth.google.backToLogin')}</span>
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card
      className="w-full max-w-[480px] border border-slate-200/90 dark:border-slate-800 shadow-2xl shadow-slate-900/5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-3xl p-6 sm:p-10"
      data-testid="google-callback-loading-card"
    >
      <CardHeader className="p-0 space-y-2 pb-6 text-center flex flex-col items-center">
        <div className="w-14 h-14 rounded-2xl bg-blue-50/90 dark:bg-blue-950/50 border border-blue-200/60 dark:border-blue-800/60 flex items-center justify-center mb-2 text-blue-600 dark:text-blue-400">
          <YoutenLogo size="md" />
        </div>
        <CardTitle className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          {t('auth.google.callbackLoadingTitle')}
        </CardTitle>
        <CardDescription className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed max-w-sm">
          {t('auth.google.callbackLoadingDesc')}
        </CardDescription>
      </CardHeader>
      <CardContent className="p-0 flex justify-center py-4">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600 dark:text-blue-400" />
      </CardContent>
    </Card>
  );
}

export default function GoogleCallbackPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background text-foreground px-4 py-8">
      <Suspense
        fallback={
          <Card
            className="w-full max-w-[480px] border border-border shadow-2xl bg-card/95 text-card-foreground backdrop-blur-md rounded-3xl p-8"
            data-testid="google-callback-suspense-fallback"
          >
            <div className="h-48 flex items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          </Card>
        }
      >
        <GoogleCallbackContent />
      </Suspense>
    </div>
  );
}
