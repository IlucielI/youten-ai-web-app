'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { apiFetch, ApiClientError } from '@/lib/api-client';
import {
  activateDocumentSummary,
  deleteDocument,
  getDocumentChatHistory,
  getDocumentDetail,
  getDocumentDownloadUrl,
  listDocumentSummaries,
  regenerateDocumentSummary,
  retryDocument,
  toggleDocumentShare,
  updateDocumentSummary,
} from '@/lib/documents-api';
import { getStoredGuestToken } from '@/lib/export-recording';
import { useTranslation } from '@/locales';
import { useTokenStore } from '@/stores/token.store';
import { useItemDetailShared } from '@/hooks/use-item-detail-shared';
import { RecordingStatus } from '@/server/constants';
import { ItemType } from '@/server/constants/recording.constant';
import type { ApiResponse } from '@/server/dtos/response.dto';
import type { RecordingDetailDto } from '@/server/schemas/recording.schema';

export type DocumentDetailTabKey = 'summary' | 'extracted_text';

const POLL_INTERVAL_MS = 3000;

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

export function useDocumentDetail(documentId: string) {
  const router = useRouter();
  const routerRef = useRef(router);
  useEffect(() => {
    routerRef.current = router;
  });

  const { t, locale } = useTranslation();
  const localeRef = useRef(locale);
  useEffect(() => {
    localeRef.current = locale;
  }, [locale]);

  const [document, setDocument] = useState<RecordingDetailDto | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<DocumentDetailTabKey>('summary');

  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState<boolean>(false);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [isRetrying, setIsRetrying] = useState<boolean>(false);
  const [pollTrigger, setPollTrigger] = useState<number>(0);

  const shared = useItemDetailShared({
    itemId: documentId,
    item: document,
    setItem: setDocument,
    locale,
    t,
    adapter: {
      fetchChatHistory: (sessionId) =>
        getDocumentChatHistory(documentId, sessionId, resolveOwnershipToken(documentId)),
      listSummaries: () =>
        listDocumentSummaries(documentId, resolveOwnershipToken(documentId)),
      activateSummary: (versionId) =>
        activateDocumentSummary(documentId, versionId, resolveOwnershipToken(documentId)),
      updateSummary: (versionId, payload) => {
        const ownershipToken = resolveOwnershipToken(documentId);
        return updateDocumentSummary(
          documentId,
          versionId,
          {
            structured_data: payload.structured_data,
            ...(payload.markdown_content !== undefined
              ? { markdown_content: payload.markdown_content }
              : {}),
            ...(ownershipToken ? { ownership_token: ownershipToken } : {}),
          },
          ownershipToken
        );
      },
      regenerateSummary: (payload) => {
        const ownershipToken = resolveOwnershipToken(documentId);
        return regenerateDocumentSummary(
          documentId,
          {
            ...payload,
            ...(ownershipToken ? { ownership_token: ownershipToken } : {}),
          },
          ownershipToken
        );
      },
      toggleShare: (enable) =>
        toggleDocumentShare(documentId, enable, resolveOwnershipToken(documentId)),
    },
  });

  const { hydrateChatSession, hydrateSummaryVersions, resetSharedState, isLoggedIn } = shared;

  const hydrateCompletedDocument = useCallback(
    (data: RecordingDetailDto, isMountedRef: { current: boolean }) => {
      hydrateChatSession(isMountedRef);
      hydrateSummaryVersions(data, isMountedRef);
    },
    [hydrateChatSession, hydrateSummaryVersions]
  );

  // Fetch document & subscribe to SSE progress (with polling fallback) until COMPLETED or FAILED
  useEffect(() => {
    if (!documentId) return;

    setDocument(null);
    setErrorMessage(null);
    setIsLoading(true);
    resetSharedState();

    const isMountedRef = { current: true };
    let pollTimer: ReturnType<typeof setTimeout> | null = null;
    let eventSource: EventSource | null = null;
    let hasHydratedCompleted = false;

    const closeEventSource = () => {
      if (!eventSource) return;
      eventSource.close();
      eventSource = null;
    };

    const scheduleFallbackPoll = () => {
      if (!isMountedRef.current || pollTimer) return;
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
        if (!isMountedRef.current) return;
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

        if (payload.status === RecordingStatus.COMPLETED) {
          closeEventSource();
          void fetchDocument(true);
          return;
        }

        if (payload.status === RecordingStatus.FAILED) {
          closeEventSource();
          setDocument((prev) =>
            prev
              ? {
                  ...prev,
                  status: RecordingStatus.FAILED,
                  error_code: (payload.error_code || payload.errorCode || prev.error_code) as RecordingDetailDto['error_code'],
                  error_message:
                    payload.error_message || payload.errorMessage || prev.error_message,
                }
              : prev
          );
          return;
        }

        if (payload.status) {
          setDocument((prev) => (prev ? { ...prev, status: payload.status as RecordingStatus } : prev));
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

    const fetchDocument = async (isPostSseRefetch = false) => {
      const ownershipToken = resolveOwnershipToken(documentId);

      try {
        const data = await getDocumentDetail(documentId, ownershipToken);
        if (!isMountedRef.current) return;
        if (!data) {
          throw new Error(
            localeRef.current === 'en' ? 'Document not found.' : 'Dokumen tidak ditemukan.'
          );
        }

        setDocument(data);
        setIsLoading(false);

        if (data.status === RecordingStatus.COMPLETED) {
          if (!hasHydratedCompleted) {
            hasHydratedCompleted = true;
            hydrateCompletedDocument(data, isMountedRef);
          }
          return;
        }

        if (data.status === RecordingStatus.FAILED) {
          return;
        }

        if (!eventSource) {
          subscribeProgressSse(ownershipToken);
        }
      } catch (err: unknown) {
        if (!isMountedRef.current) return;
        if (isPostSseRefetch) {
          setIsLoading(false);
          scheduleFallbackPoll();
          return;
        }

        const isNotFound = err instanceof ApiClientError && err.status === 404;
        if (isNotFound) {
          try {
            const recRes = await apiFetch<ApiResponse<RecordingDetailDto>>(
              `/api/recordings/${documentId}`,
              { headers: ownershipToken ? { 'x-ownership-token': ownershipToken } : undefined }
            );
            if (isMountedRef.current && recRes?.data && recRes.data.item_type !== ItemType.DOCUMENT) {
              const isTerminal =
                recRes.data.status === RecordingStatus.COMPLETED ||
                recRes.data.status === RecordingStatus.FAILED;
              routerRef.current.replace(
                isTerminal ? `/recordings/${documentId}` : `/recordings/${documentId}/processing`
              );
              return;
            }
          } catch {
            // Fall through to standard not-found error
          }
        }

        if (!isMountedRef.current) return;
        setIsLoading(false);
        const msg =
          err instanceof Error
            ? err.message
            : localeRef.current === 'en'
              ? 'Document not found.'
              : 'Dokumen tidak ditemukan.';
        setErrorMessage(msg);
      }
    };

    void fetchDocument();

    return () => {
      isMountedRef.current = false;
      closeEventSource();
      if (pollTimer) clearTimeout(pollTimer);
    };
  }, [documentId, hydrateCompletedDocument, resetSharedState, pollTrigger]);

  const handleDownload = useCallback(async () => {
    if (!documentId) return;
    setIsDownloading(true);
    try {
      const ownershipToken = resolveOwnershipToken(documentId);
      const res = await getDocumentDownloadUrl(documentId, ownershipToken);
      if (!res?.download_url) {
        throw new Error('Missing download URL');
      }
      if (typeof window !== 'undefined') {
        window.open(res.download_url, '_blank', 'noopener,noreferrer');
      }
    } catch {
      toast.error(t('documents.detail.downloadError'));
    } finally {
      setIsDownloading(false);
    }
  }, [documentId, t]);

  const handleDelete = useCallback(async () => {
    if (!documentId) return;
    setIsDeleting(true);
    try {
      const ownershipToken = resolveOwnershipToken(documentId);
      await deleteDocument(documentId, ownershipToken);
      toast.success(t('documents.detail.deleteSuccess'));
      setIsDeleteOpen(false);
      routerRef.current.push(isLoggedIn ? '/dashboard' : '/');
    } catch {
      toast.error(t('documents.detail.deleteError'));
    } finally {
      setIsDeleting(false);
    }
  }, [documentId, isLoggedIn, t]);

  const handleRetry = useCallback(async () => {
    if (!documentId) return;
    setIsRetrying(true);
    try {
      const ownershipToken = resolveOwnershipToken(documentId);
      await retryDocument(documentId, ownershipToken);
      setDocument((prev) =>
        prev ? { ...prev, status: RecordingStatus.QUEUED, error_code: null, error_message: null } : prev
      );
      setPollTrigger((prev) => prev + 1);
      toast.success(t('pipeline.errors.restartingMessage'));
    } catch {
      toast.error(t('pipeline.errors.retryFailedMessage'));
    } finally {
      setIsRetrying(false);
    }
  }, [documentId, t]);

  return {
    document,
    isLoading,
    errorMessage,
    activeTab,
    setActiveTab,
    allSummaries: shared.allSummaries,
    summaryVersions: shared.summaryVersions,
    selectedVersionId: shared.selectedVersionId,
    activeSummaryData: shared.activeSummaryData,
    isActivatingVersion: shared.isActivatingVersion,
    isRegenerateOpen: shared.isRegenerateOpen,
    setIsRegenerateOpen: shared.setIsRegenerateOpen,
    isRegenerating: shared.isRegenerating,
    isUpdatingSummary: shared.isUpdatingSummary,
    handleSelectVersion: shared.handleSelectVersion,
    handleActivateVersion: shared.handleActivateVersion,
    handleRegenerate: shared.handleRegenerate,
    updateSummaryVersion: shared.updateSummaryVersion,
    isShareOpen: shared.isShareOpen,
    setIsShareOpen: shared.setIsShareOpen,
    isShared: shared.isShared,
    shareToken: shared.shareToken,
    handleToggleShare: shared.handleToggleShare,
    isExportOpen: shared.isExportOpen,
    setIsExportOpen: shared.setIsExportOpen,
    handleExport: shared.handleExport,
    isDownloading,
    handleDownload,
    isDeleteOpen,
    setIsDeleteOpen,
    isDeleting,
    handleDelete,
    isRetrying,
    handleRetry,
    isLoggedIn: shared.isLoggedIn,
    isClaiming: shared.isClaiming,
    handleManualClaim: shared.handleManualClaim,
    canExportPdf: shared.canExportPdf,
  };
}
