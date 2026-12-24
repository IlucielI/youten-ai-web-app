'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch, ApiClientError } from '@/lib/api-client';
import { getDocumentDetail, retryDocument } from '@/lib/documents-api';
import { getStoredGuestToken } from '@/lib/export-recording';
import { useTokenStore } from '@/stores/token.store';
import { useTranslation } from '@/locales';
import {
  RecordingStatus,
  ItemType,
} from '@/server/constants/recording.constant';
import type { ApiResponse } from '@/server/dtos/response.dto';
import type { RecordingDetailDto } from '@/server/schemas/recording.schema';

const POLL_INTERVAL_MS = 3000;
const COMPLETED_REDIRECT_DELAY_MS = 800;

function resolveOwnershipToken(documentId: string): string | undefined {
  const storeToken = useTokenStore.getState().getGuestToken(documentId);
  if (storeToken) return storeToken;
  const stored = getStoredGuestToken(documentId);
  if (stored) return stored;
  if (typeof window !== 'undefined') {
    return new URLSearchParams(window.location.search).get('token') || undefined;
  }
  return undefined;
}

function buildProgressSseUrl(documentId: string, ownershipToken?: string): string {
  return ownershipToken
    ? `/api/documents/${documentId}/progress?token=${encodeURIComponent(ownershipToken)}`
    : `/api/documents/${documentId}/progress`;
}

export interface UseDocumentProcessingOptions {
  documentId: string;
}

export function useDocumentProcessing({ documentId }: UseDocumentProcessingOptions) {
  const router = useRouter();
  const routerRef = useRef(router);
  useEffect(() => {
    routerRef.current = router;
  });

  const { t, locale } = useTranslation();
  const tRef = useRef(t);
  useEffect(() => {
    tRef.current = t;
  }, [t]);

  const [document, setDocument] = useState<RecordingDetailDto | null>(null);
  const [status, setStatus] = useState<string>(RecordingStatus.QUEUED);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRetrying, setIsRetrying] = useState<boolean>(false);
  const [retryTrigger, setRetryTrigger] = useState<number>(0);

  useEffect(() => {
    if (!documentId) return;

    let isMounted = true;
    let pollTimer: ReturnType<typeof setTimeout> | null = null;
    let redirectTimer: ReturnType<typeof setTimeout> | null = null;
    let eventSource: EventSource | null = null;

    const closeEventSource = () => {
      if (!eventSource) return;
      eventSource.close();
      eventSource = null;
    };

    const scheduleRedirectToDetail = () => {
      if (redirectTimer) return;
      redirectTimer = setTimeout(() => {
        routerRef.current.replace(`/documents/${documentId}`);
      }, COMPLETED_REDIRECT_DELAY_MS);
    };

    const scheduleFallbackPoll = () => {
      if (!isMounted || pollTimer) return;
      pollTimer = setTimeout(() => {
        pollTimer = null;
        void fetchDocument();
      }, POLL_INTERVAL_MS);
    };

    const subscribeProgressSse = (ownershipToken?: string) => {
      if (typeof window === 'undefined' || !window.EventSource) {
        scheduleFallbackPoll();
        return;
      }

      closeEventSource();
      eventSource = new EventSource(buildProgressSseUrl(documentId, ownershipToken));

      const handleProgress = (event: MessageEvent) => {
        if (!isMounted) return;
        let payload: {
          status?: string;
          error_code?: string;
          error_message?: string;
          errorCode?: string;
          errorMessage?: string;
        };
        try {
          payload = JSON.parse(event.data);
        } catch {
          return;
        }

        const nextStatus = payload.status;
        if (!nextStatus) return;

        setStatus(nextStatus);

        if (nextStatus === RecordingStatus.COMPLETED) {
          closeEventSource();
          scheduleRedirectToDetail();
          return;
        }

        if (nextStatus === RecordingStatus.FAILED) {
          closeEventSource();
          setErrorCode(payload.error_code || payload.errorCode || null);
          setErrorMessage(payload.error_message || payload.errorMessage || null);
        }
      };

      eventSource.onmessage = handleProgress;
      if (typeof eventSource.addEventListener === 'function') {
        eventSource.addEventListener('progress', handleProgress as EventListener);
      }

      eventSource.onerror = () => {
        closeEventSource();
        scheduleFallbackPoll();
      };
    };

    const tryRedirectIfRecording = async (ownershipToken?: string): Promise<boolean> => {
      try {
        const res = await apiFetch<ApiResponse<RecordingDetailDto>>(
          `/api/recordings/${documentId}`,
          {
            headers: ownershipToken ? { 'x-ownership-token': ownershipToken } : undefined,
          }
        );
        if (!isMounted || !res?.data) return false;
        if (res.data.item_type === ItemType.DOCUMENT) return false;

        const isTerminal =
          res.data.status === RecordingStatus.COMPLETED ||
          res.data.status === RecordingStatus.FAILED;
        const targetPath = isTerminal
          ? `/recordings/${documentId}`
          : `/recordings/${documentId}/processing`;
        routerRef.current.replace(targetPath);
        return true;
      } catch {
        return false;
      }
    };

    const fetchDocument = async () => {
      const ownershipToken = resolveOwnershipToken(documentId);

      try {
        const data = await getDocumentDetail(documentId, ownershipToken);
        if (!isMounted) return;

        setDocument(data);
        setStatus(data.status);
        setErrorCode(data.error_code ?? null);
        setErrorMessage(data.error_message ?? null);
        setIsLoading(false);

        if (data.status === RecordingStatus.COMPLETED) {
          closeEventSource();
          scheduleRedirectToDetail();
          return;
        }

        if (data.status === RecordingStatus.FAILED) {
          closeEventSource();
          return;
        }

        if (!eventSource) {
          subscribeProgressSse(ownershipToken);
        }
      } catch (err: unknown) {
        if (!isMounted) return;
        const isNotFound = err instanceof ApiClientError && err.status === 404;
        if (isNotFound) {
          const redirected = await tryRedirectIfRecording(ownershipToken);
          if (redirected || !isMounted) return;
        }

        setIsLoading(false);
        setStatus(RecordingStatus.FAILED);
        setErrorMessage(
          err instanceof Error ? err.message : tRef.current('documents.detail.notFound')
        );
      }
    };

    void fetchDocument();

    return () => {
      isMounted = false;
      closeEventSource();
      if (pollTimer) clearTimeout(pollTimer);
      if (redirectTimer) clearTimeout(redirectTimer);
    };
  }, [documentId, retryTrigger]);

  const handleRetry = useCallback(async () => {
    if (!documentId || isRetrying) return;
    setIsRetrying(true);
    setErrorCode(null);
    setErrorMessage(null);

    try {
      const ownershipToken = resolveOwnershipToken(documentId);
      const res = await retryDocument(documentId, ownershipToken);
      setStatus(res?.status || RecordingStatus.QUEUED);
      setRetryTrigger((prev) => prev + 1);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : t('documents.processing.retryFailedMessage');
      setStatus(RecordingStatus.FAILED);
      setErrorCode('ERR_RETRY_FAILED');
      setErrorMessage(msg);
    } finally {
      setIsRetrying(false);
    }
  }, [documentId, isRetrying, t]);

  const documentTitle =
    document?.title ||
    (isLoading
      ? t('documents.processing.loadingTitle')
      : t('documents.processing.defaultTitle'));

  return {
    document,
    documentTitle,
    status,
    errorCode,
    errorMessage,
    isLoading,
    isRetrying,
    handleRetry,
    router,
    t,
    locale,
  };
}
