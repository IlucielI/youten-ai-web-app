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
import { claimSingleRecording } from '@/lib/claim';
import { exportRecordingFile, getStoredGuestToken } from '@/lib/export-recording';
import { useTranslation } from '@/locales';
import { useChatStore } from '@/stores/chat.store';
import { useTokenStore } from '@/stores/token.store';
import { usePermissions } from '@/hooks/use-permissions';
import { RecordingStatus, ChatRole } from '@/server/constants';
import { TemplateKey } from '@/server/constants/template.constant';
import { ExportFormat, ItemType } from '@/server/constants/recording.constant';
import type { ApiResponse } from '@/server/dtos/response.dto';
import type { RecordingDetailDto } from '@/server/schemas/recording.schema';
import type { SummaryData } from '@/components/organisms/summary-viewer';
import type { SummaryVersionItem } from '@/components/molecules/summary-version-tabs';
import type { UserProfileResponse } from '@/server/dtos/auth.dto';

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

  const [allSummaries, setAllSummaries] = useState<SummaryData[]>([]);
  const [summaryVersions, setSummaryVersions] = useState<SummaryVersionItem[]>([]);
  const [selectedVersionId, setSelectedVersionId] = useState<string>('');
  const [isActivatingVersion, setIsActivatingVersion] = useState<boolean>(false);
  const [isRegenerateOpen, setIsRegenerateOpen] = useState<boolean>(false);
  const [isRegenerating, setIsRegenerating] = useState<boolean>(false);
  const [isUpdatingSummary, setIsUpdatingSummary] = useState<boolean>(false);
  const [activeSummaryData, setActiveSummaryData] = useState<SummaryData | null>(null);

  const [isShareOpen, setIsShareOpen] = useState<boolean>(false);
  const [isShared, setIsShared] = useState<boolean>(false);
  const [shareToken, setShareToken] = useState<string | null>(null);

  const [isExportOpen, setIsExportOpen] = useState<boolean>(false);

  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState<boolean>(false);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [isRetrying, setIsRetrying] = useState<boolean>(false);
  const [pollTrigger, setPollTrigger] = useState<number>(0);

  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [isClaiming, setIsClaiming] = useState<boolean>(false);
  const [currentUser, setCurrentUser] = useState<UserProfileResponse | null>(null);

  const { canExportPdf } = usePermissions(currentUser);

  const setRecordingIdChat = useChatStore((state) => state.setRecordingId);
  const setSessionId = useChatStore((state) => state.setSessionId);
  const setMessages = useChatStore((state) => state.setMessages);

  const hydrateCompletedDocument = useCallback(
    (data: RecordingDetailDto, isMountedRef: { current: boolean }) => {
      const ownershipToken = resolveOwnershipToken(documentId);

      setRecordingIdChat(documentId);
      const savedSessionId =
        typeof window !== 'undefined'
          ? localStorage.getItem(`youten_chat_session_${documentId}`)
          : null;

      if (savedSessionId) {
        setSessionId(savedSessionId);
        getDocumentChatHistory(documentId, savedSessionId, ownershipToken)
          .then((messages) => {
            if (!isMountedRef.current || messages.length === 0) return;
            setMessages(
              messages.map((m) => ({
                id: m.id,
                role: m.role as ChatRole,
                content: m.content,
                timestamp: m.created_at,
              }))
            );
          })
          .catch(() => {
            // Ignore failure restoring chat history
          });
      }

      if (data.active_summary) {
        const initialVerId = data.active_summary.id || 'ver-1';
        setSelectedVersionId(initialVerId);
        const initialSummary: SummaryData = {
          id: initialVerId,
          version: data.active_summary.version || 1,
          template_category: data.active_summary.template_category || data.selected_template,
          custom_angle: data.active_summary.custom_angle,
          structured_data: data.active_summary.structured_data || null,
          markdown_content: data.active_summary.markdown_content,
          is_active: true,
          created_at: data.active_summary.created_at || data.created_at,
        };
        setActiveSummaryData(initialSummary);
        setAllSummaries([initialSummary]);
        setSummaryVersions([
          {
            id: initialVerId,
            version: data.active_summary.version || 1,
            template_category: data.active_summary.template_category || data.selected_template,
            is_active: true,
            created_at: data.active_summary.created_at || data.created_at,
          },
        ]);
      }

      listDocumentSummaries(documentId, ownershipToken)
        .then((versions) => {
          if (!isMountedRef.current || versions.length === 0) return;

          const fullSummaries: SummaryData[] = versions.map((item) => ({
            id: item.id,
            version: item.version,
            template_category: item.template_category,
            custom_angle: item.custom_angle,
            structured_data: item.structured_data,
            markdown_content: item.markdown_content,
            is_active: item.is_active,
            created_at: item.created_at,
          }));
          setAllSummaries(fullSummaries);
          setSummaryVersions(
            fullSummaries.map((s) => ({
              id: s.id || '',
              version: s.version || 1,
              template_category: s.template_category,
              is_active: !!s.is_active,
              created_at: s.created_at,
            }))
          );

          const activeVer = fullSummaries.find((s) => s.is_active) || fullSummaries[0];
          if (activeVer) {
            setSelectedVersionId(activeVer.id || '');
            setActiveSummaryData(activeVer);
          }
        })
        .catch(() => {
          // Keep initial active summary
        });
    },
    [documentId, setRecordingIdChat, setSessionId, setMessages]
  );

  // Fetch document & subscribe to SSE progress (with polling fallback) until COMPLETED or FAILED
  useEffect(() => {
    if (!documentId) return;

    setDocument(null);
    setErrorMessage(null);
    setIsLoading(true);
    setAllSummaries([]);
    setSummaryVersions([]);
    setSelectedVersionId('');
    setActiveSummaryData(null);
    setIsShared(false);
    setShareToken(null);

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
  }, [documentId, hydrateCompletedDocument, pollTrigger]);

  // Fetch auth profile once document is loaded
  const loadedDocId = document?.id;
  useEffect(() => {
    if (!loadedDocId) return;
    let mounted = true;
    apiFetch<ApiResponse<UserProfileResponse>>('/api/auth/me')
      .then((res) => {
        if (!mounted) return;
        if (res && (res.status === 'success' || (res.status as string) === 'SUCCESS') && res.data) {
          setIsLoggedIn(true);
          setCurrentUser(res.data);
        }
      })
      .catch(() => {
        if (!mounted) return;
        setIsLoggedIn(false);
        setCurrentUser(null);
      });
    return () => {
      mounted = false;
    };
  }, [loadedDocId]);

  const handleManualClaim = useCallback(async () => {
    if (!document) return;
    setIsClaiming(true);
    try {
      const success = await claimSingleRecording(document.id);
      if (success) {
        setDocument((prev) => (prev ? { ...prev, is_guest: false } : prev));
      }
    } finally {
      setIsClaiming(false);
    }
  }, [document]);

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

  const handleSelectVersion = useCallback(
    (versionId: string) => {
      setSelectedVersionId(versionId);
      const targetSummary = allSummaries.find((s) => s.id === versionId);
      if (targetSummary) {
        setActiveSummaryData(targetSummary);
      }
    },
    [allSummaries]
  );

  const handleActivateVersion = useCallback(
    async (versionId: string) => {
      if (!documentId) return;
      try {
        setIsActivatingVersion(true);
        const ownershipToken = resolveOwnershipToken(documentId);
        const activated = await activateDocumentSummary(documentId, versionId, ownershipToken);

        if (activated) {
          setAllSummaries((prev) => prev.map((s) => ({ ...s, is_active: s.id === versionId })));
          setSummaryVersions((prev) => prev.map((v) => ({ ...v, is_active: v.id === versionId })));
          setActiveSummaryData((prev) =>
            prev ? { ...prev, is_active: prev.id === versionId } : prev
          );
          toast.success(
            localeRef.current === 'en'
              ? `Version ${activated.version} set as active!`
              : `Versi ${activated.version} berhasil dijadikan versi aktif!`
          );
        }
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : localeRef.current === 'en'
              ? 'Failed to activate summary version.'
              : 'Gagal mengaktifkan versi ringkasan.';
        toast.error(msg);
      } finally {
        setIsActivatingVersion(false);
      }
    },
    [documentId]
  );

  const updateSummaryVersion = useCallback(
    async (
      versionId: string,
      payload: { structured_data: Record<string, unknown>; markdown_content?: string }
    ) => {
      if (!documentId || !versionId) return null;

      try {
        setIsUpdatingSummary(true);
        const ownershipToken = resolveOwnershipToken(documentId);
        const updated = await updateDocumentSummary(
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

        if (!updated) return null;

        setAllSummaries((prev) =>
          prev.map((s) =>
            s.id === versionId
              ? { ...s, structured_data: updated.structured_data, markdown_content: updated.markdown_content }
              : s
          )
        );
        setActiveSummaryData((prev) =>
          prev && prev.id === versionId
            ? { ...prev, structured_data: updated.structured_data, markdown_content: updated.markdown_content }
            : prev
        );
        setDocument((prev) => {
          if (!prev || prev.active_summary?.id !== versionId) return prev;
          return {
            ...prev,
            active_summary: {
              ...prev.active_summary,
              structured_data: updated.structured_data,
              markdown_content: updated.markdown_content,
            },
          };
        });
        toast.success(
          localeRef.current === 'en'
            ? 'Summary updated successfully'
            : 'Ringkasan berhasil diperbarui'
        );
        return updated;
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : localeRef.current === 'en'
              ? 'Failed to update summary'
              : 'Gagal memperbarui ringkasan';
        toast.error(msg);
        throw err;
      } finally {
        setIsUpdatingSummary(false);
      }
    },
    [documentId]
  );

  const handleRegenerate = useCallback(
    async (payload: {
      templateCategory: TemplateKey;
      customAngle?: string;
      outputLanguage?: string;
      targetAudience?: string;
    }) => {
      if (!documentId) return;

      try {
        setIsRegenerating(true);
        const ownershipToken = resolveOwnershipToken(documentId);
        const regenerated = await regenerateDocumentSummary(
          documentId,
          {
            template_category: payload.templateCategory,
            custom_angle: payload.customAngle,
            ...(payload.outputLanguage ? { output_language: payload.outputLanguage } : {}),
            ...(payload.targetAudience ? { target_audience: payload.targetAudience } : {}),
            ...(ownershipToken ? { ownership_token: ownershipToken } : {}),
          },
          ownershipToken
        );

        if (regenerated) {
          const newSummary: SummaryData = {
            id: regenerated.id,
            version: regenerated.version,
            template_category: regenerated.template_category as TemplateKey,
            custom_angle: regenerated.custom_angle,
            structured_data: regenerated.structured_data,
            markdown_content: regenerated.markdown_content,
            is_active: true,
            created_at: regenerated.created_at,
          };
          const newVersionItem: SummaryVersionItem = {
            id: regenerated.id,
            version: regenerated.version,
            template_category: regenerated.template_category as TemplateKey,
            is_active: true,
            created_at: regenerated.created_at,
          };

          setAllSummaries((prev) => [...prev.map((s) => ({ ...s, is_active: false })), newSummary]);
          setSummaryVersions((prev) => [
            ...prev.map((v) => ({ ...v, is_active: false })),
            newVersionItem,
          ]);
          setSelectedVersionId(regenerated.id);
          setActiveSummaryData(newSummary);
          toast.success(
            localeRef.current === 'en'
              ? `New summary version (${regenerated.version}) generated!`
              : `Versi ringkasan baru (${regenerated.version}) berhasil dibuat!`
          );
        }

        setIsRegenerateOpen(false);
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : localeRef.current === 'en'
              ? 'Failed to regenerate summary'
              : 'Gagal membuat versi ringkasan baru';
        toast.error(msg);
      } finally {
        setIsRegenerating(false);
      }
    },
    [documentId]
  );

  const handleToggleShare = useCallback(
    async (enable: boolean) => {
      if (!documentId) return;

      try {
        const ownershipToken = resolveOwnershipToken(documentId);
        const data = await toggleDocumentShare(documentId, enable, ownershipToken);

        if (data) {
          setIsShared(data.is_share_enabled);
          setShareToken(data.share_token || null);
          toast.success(
            enable
              ? localeRef.current === 'en'
                ? 'Public link enabled'
                : 'Tautan publik diaktifkan'
              : localeRef.current === 'en'
                ? 'Public link disabled'
                : 'Tautan publik dinonaktifkan'
          );
        }
      } catch (err) {
        toast.error(
          localeRef.current === 'en'
            ? 'Failed to update public link settings'
            : 'Gagal memperbarui pengaturan tautan publik'
        );
        throw err;
      }
    },
    [documentId]
  );

  const handleExport = useCallback(
    async (format: ExportFormat) => {
      if (!document) return;
      await exportRecordingFile({
        recordingId: documentId,
        format,
        recording: document,
        activeSummaryData,
        speakerLabels: {},
        onSuccess: (fmt) => {
          if (fmt === ExportFormat.DOCX) {
            toast.success(t('recording.exportMenu.docxSuccessToast'));
          }
        },
      });
    },
    [document, documentId, activeSummaryData, t]
  );

  return {
    document,
    isLoading,
    errorMessage,
    activeTab,
    setActiveTab,
    allSummaries,
    summaryVersions,
    selectedVersionId,
    activeSummaryData,
    isActivatingVersion,
    isRegenerateOpen,
    setIsRegenerateOpen,
    isRegenerating,
    isUpdatingSummary,
    handleSelectVersion,
    handleActivateVersion,
    handleRegenerate,
    updateSummaryVersion,
    isShareOpen,
    setIsShareOpen,
    isShared,
    shareToken,
    handleToggleShare,
    isExportOpen,
    setIsExportOpen,
    handleExport,
    isDownloading,
    handleDownload,
    isDeleteOpen,
    setIsDeleteOpen,
    isDeleting,
    handleDelete,
    isRetrying,
    handleRetry,
    isLoggedIn,
    isClaiming,
    handleManualClaim,
    canExportPdf,
  };
}
