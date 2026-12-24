import { useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCalendarStore } from '@/stores/calendar.store';
import { CalendarCallbackStatus } from '@/server/constants/ui.constant';
import { toast } from 'sonner';

export { CalendarCallbackStatus };

export function useCalendarCallback() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const handleCallback = useCalendarStore((s) => s.handleCallback);

  const [status, setStatus] = useState<CalendarCallbackStatus>(CalendarCallbackStatus.PROCESSING);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const calledRef = useRef(false);

  useEffect(() => {
    if (calledRef.current) return;
    calledRef.current = true;

    const code = searchParams.get('code');
    const state = searchParams.get('state');
    const errorParam = searchParams.get('error');

    if (errorParam) {
      setStatus(CalendarCallbackStatus.ERROR);
      setErrorMessage(`Google authorization denied: ${errorParam}`);
      return;
    }

    if (!code || !state) {
      setStatus(CalendarCallbackStatus.ERROR);
      setErrorMessage('Missing authorization code or state parameter from Google OAuth.');
      return;
    }

    handleCallback(code, state)
      .then(() => {
        setStatus(CalendarCallbackStatus.SUCCESS);
        toast.success('Google Calendar successfully connected!');
        setTimeout(() => {
          router.push('/settings?tab=integrations');
        }, 1500);
      })
      .catch((err: unknown) => {
        setStatus(CalendarCallbackStatus.ERROR);
        setErrorMessage(
          err instanceof Error ? err.message : 'Failed to finalize Google Calendar connection'
        );
      });
  }, [searchParams, handleCallback, router]);

  return {
    router,
    status,
    errorMessage,
  };
}

