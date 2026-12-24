import { useState, useEffect, useRef, useCallback } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { toast } from 'sonner';
import { claimSingleRecording } from '@/lib/claim';
import { exportRecordingFile } from '@/lib/export-recording';
import { useAuthStore } from '@/stores/auth.store';
import { useChatStore } from '@/stores/chat.store';
import { usePermissions } from '@/hooks/use-permissions';
import { ChatRole } from '@/server/constants';
import { TemplateKey } from '@/server/constants/template.constant';
import { ExportFormat } from '@/server/constants/recording.constant';
import type { RecordingDetailDto } from '@/server/schemas/recording.schema';
import type { SummaryData } from '@/components/organisms/summary-viewer';
import type { SummaryVersionItem } from '@/components/molecules/summary-version-tabs';
import type { SummaryVersionResponse } from '@/server/dtos/summary.dto';
import type { UserProfileResponse } from '@/server/dtos/auth.dto';
import type { ChatMessageResponseDto } from '@/server/schemas/chat.schema';

export interface ItemDetailAdapter {
  fetchChatHistory: (sessionId: string) => Promise<ChatMessageResponseDto[]>;
  listSummaries: () => Promise<SummaryVersionResponse[]>;
  activateSummary: (versionId: string) => Promise<SummaryVersionResponse | null | undefined>;
  updateSummary: (
    versionId: string,
    payload: { structured_data: Record<string, unknown>; markdown_content?: string }
  ) => Promise<SummaryVersionResponse | null | undefined>;
  regenerateSummary: (payload: {
    template_category: TemplateKey;
    custom_angle?: string;
    output_language?: string;
    target_audience?: string;
  }) => Promise<SummaryVersionResponse | null | undefined>;
  toggleShare: (
    enable: boolean
  ) => Promise<{ is_share_enabled: boolean; share_token?: string | null } | null | undefined>;
}

export interface UseItemDetailSharedOptions {
  itemId: string;
  item: RecordingDetailDto | null;
  setItem: Dispatch<SetStateAction<RecordingDetailDto | null>>;
  locale: string;
  t: (key: string) => string;
  speakerLabels?: Record<string, string>;
  adapter: ItemDetailAdapter;
}

function mapSummaryVersionToData(item: SummaryVersionResponse): SummaryData {
  return {
    id: item.id,
    version: item.version,
    template_category: item.template_category,
    custom_angle: item.custom_angle,
    structured_data: item.structured_data,
    markdown_content: item.markdown_content,
    is_active: item.is_active,
    created_at: item.created_at,
  };
}

function mapSummaryDataToTab(summary: SummaryData): SummaryVersionItem {
  return {
    id: summary.id || '',
    version: summary.version || 1,
    template_category: summary.template_category,
    is_active: !!summary.is_active,
    created_at: summary.created_at,
  };
}

export function useItemDetailShared({
  itemId,
  item,
  setItem,
  locale,
  t,
  speakerLabels,
  adapter,
}: UseItemDetailSharedOptions) {
  const localeRef = useRef(locale);
  useEffect(() => {
    localeRef.current = locale;
  }, [locale]);

  const adapterRef = useRef(adapter);
  useEffect(() => {
    adapterRef.current = adapter;
  });

  // Summary versions & regenerate modal state
  const [allSummaries, setAllSummaries] = useState<SummaryData[]>([]);
  const [summaryVersions, setSummaryVersions] = useState<SummaryVersionItem[]>([]);
  const [selectedVersionId, setSelectedVersionId] = useState<string>('');
  const [isActivatingVersion, setIsActivatingVersion] = useState<boolean>(false);
  const [isRegenerateOpen, setIsRegenerateOpen] = useState<boolean>(false);
  const [isRegenerating, setIsRegenerating] = useState<boolean>(false);
  const [isUpdatingSummary, setIsUpdatingSummary] = useState<boolean>(false);
  const [activeSummaryData, setActiveSummaryData] = useState<SummaryData | null>(null);

  // Share & Export Dialog State
  const [isShareOpen, setIsShareOpen] = useState<boolean>(false);
  const [isShared, setIsShared] = useState<boolean>(false);
  const [shareToken, setShareToken] = useState<string | null>(null);
  const [isExportOpen, setIsExportOpen] = useState<boolean>(false);

  // Auth & Claim State
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [isClaiming, setIsClaiming] = useState<boolean>(false);
  const [currentUser, setCurrentUser] = useState<UserProfileResponse | null>(null);

  const { canExportPdf } = usePermissions(currentUser);

  const setRecordingIdChat = useChatStore((state) => state.setRecordingId);
  const setSessionId = useChatStore((state) => state.setSessionId);
  const setMessages = useChatStore((state) => state.setMessages);

  // Check authenticated user profile once item loads (used for guest claim UI & Pro PDF export gating)
  const loadedItemId = item?.id;
  useEffect(() => {
    if (!loadedItemId) return;
    let mounted = true;
    useAuthStore
      .getState()
      .ensureAuthUser()
      .then((authUser) => {
        if (!mounted) return;
        setIsLoggedIn(Boolean(authUser));
        setCurrentUser(authUser);
      })
      .catch(() => {
        if (!mounted) return;
        setIsLoggedIn(false);
        setCurrentUser(null);
      });
    return () => {
      mounted = false;
    };
  }, [loadedItemId]);

  const resetSharedState = useCallback(() => {
    setAllSummaries([]);
    setSummaryVersions([]);
    setSelectedVersionId('');
    setActiveSummaryData(null);
    setIsShared(false);
    setShareToken(null);
  }, []);

  const hydrateChatSession = useCallback(
    (isMountedRef: { current: boolean }) => {
      setRecordingIdChat(itemId);
      const savedSessionId =
        typeof window !== 'undefined'
          ? localStorage.getItem(`youten_chat_session_${itemId}`)
          : null;
      if (!savedSessionId) return;

      setSessionId(savedSessionId);
      adapterRef.current
        .fetchChatHistory(savedSessionId)
        .then((messages) => {
          if (!isMountedRef.current || !Array.isArray(messages) || messages.length === 0) return;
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
    },
    [itemId, setRecordingIdChat, setSessionId, setMessages]
  );

  const hydrateSummaryVersions = useCallback(
    (data: RecordingDetailDto, isMountedRef: { current: boolean }) => {
      if (data.active_summary) {
        const initialVerId = data.active_summary.id || 'ver-1';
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
        setSelectedVersionId(initialVerId);
        setActiveSummaryData(initialSummary);
        setAllSummaries([initialSummary]);
        setSummaryVersions([mapSummaryDataToTab(initialSummary)]);
      }

      adapterRef.current
        .listSummaries()
        .then((versions) => {
          if (!isMountedRef.current || !Array.isArray(versions) || versions.length === 0) return;

          const fullSummaries = versions.map(mapSummaryVersionToData);
          setAllSummaries(fullSummaries);
          setSummaryVersions(fullSummaries.map(mapSummaryDataToTab));

          const activeVer = fullSummaries.find((s) => s.is_active) || fullSummaries[0];
          if (activeVer) {
            setSelectedVersionId(activeVer.id || '');
            setActiveSummaryData(activeVer);
          }
        })
        .catch(() => {
          // Gracefully keep initial active summary
        });
    },
    []
  );

  const handleManualClaim = useCallback(async () => {
    if (!item) return;
    setIsClaiming(true);
    try {
      const success = await claimSingleRecording(item.id);
      if (success) {
        setItem((prev) => (prev ? { ...prev, is_guest: false } : prev));
      }
    } finally {
      setIsClaiming(false);
    }
  }, [item, setItem]);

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
      if (!itemId) return;
      try {
        setIsActivatingVersion(true);
        const activated = await adapterRef.current.activateSummary(versionId);
        if (!activated) return;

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
    [itemId]
  );

  const updateSummaryVersion = useCallback(
    async (
      versionId: string,
      payload: { structured_data: Record<string, unknown>; markdown_content?: string }
    ) => {
      if (!itemId || !versionId) return null;

      try {
        setIsUpdatingSummary(true);
        const updated = await adapterRef.current.updateSummary(versionId, payload);
        if (!updated) return null;

        setAllSummaries((prev) =>
          prev.map((s) =>
            s.id === versionId
              ? {
                  ...s,
                  structured_data: updated.structured_data,
                  markdown_content: updated.markdown_content,
                }
              : s
          )
        );
        setActiveSummaryData((prev) =>
          prev && prev.id === versionId
            ? {
                ...prev,
                structured_data: updated.structured_data,
                markdown_content: updated.markdown_content,
              }
            : prev
        );
        setItem((prev) => {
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
    [itemId, setItem]
  );

  const handleRegenerate = useCallback(
    async (payload: {
      templateCategory: TemplateKey;
      customAngle?: string;
      outputLanguage?: string;
      targetAudience?: string;
    }) => {
      if (!itemId) return;

      try {
        setIsRegenerating(true);
        const regenerated = await adapterRef.current.regenerateSummary({
          template_category: payload.templateCategory,
          custom_angle: payload.customAngle,
          ...(payload.outputLanguage ? { output_language: payload.outputLanguage } : {}),
          ...(payload.targetAudience ? { target_audience: payload.targetAudience } : {}),
        });

        if (regenerated) {
          const newSummary = mapSummaryVersionToData({ ...regenerated, is_active: true });
          const newVersionItem = mapSummaryDataToTab(newSummary);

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
    [itemId]
  );

  const handleToggleShare = useCallback(
    async (enable: boolean) => {
      if (!itemId) return;

      try {
        const data = await adapterRef.current.toggleShare(enable);
        if (!data) return;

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
      } catch (err) {
        toast.error(
          localeRef.current === 'en'
            ? 'Failed to update public link settings'
            : 'Gagal memperbarui pengaturan tautan publik'
        );
        throw err;
      }
    },
    [itemId]
  );

  const handleExport = useCallback(
    async (format: ExportFormat) => {
      if (!item) return;
      await exportRecordingFile({
        recordingId: itemId,
        format,
        recording: item,
        activeSummaryData,
        speakerLabels: speakerLabels || {},
        onSuccess: (fmt) => {
          if (fmt === ExportFormat.DOCX) {
            toast.success(t('recording.exportMenu.docxSuccessToast'));
          }
        },
      });
    },
    [item, itemId, activeSummaryData, speakerLabels, t]
  );

  return {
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
    isLoggedIn,
    isClaiming,
    handleManualClaim,
    canExportPdf,
    resetSharedState,
    hydrateChatSession,
    hydrateSummaryVersions,
  };
}
