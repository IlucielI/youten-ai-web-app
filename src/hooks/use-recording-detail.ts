import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api-client';
import { getStoredGuestToken } from '@/lib/export-recording';
import { useTranslation } from '@/locales';
import { usePlayerStore } from '@/stores/player.store';
import { useTokenStore } from '@/stores/token.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { useItemDetailShared } from '@/hooks/use-item-detail-shared';
import { RecordingStatus } from '@/server/constants';
import { ItemType, getDocumentRoute } from '@/server/constants/recording.constant';
import type { ApiResponse } from '@/server/dtos/response.dto';
import type { RecordingDetailDto } from '@/server/schemas/recording.schema';
import type { RecordingTabKey } from '@/components/molecules/recording-tabs';
import type { SummaryVersionResponse } from '@/server/dtos/summary.dto';
import type { TranscriptSegmentDTO, VideoKeyframeDTO } from '@/server/dtos/recording.dto';
import type { CommentResponse, CreateCommentRequest } from '@/server/dtos/comment.dto';
import type { RecordingAnalyticsDTO } from '@/server/dtos/analytics.dto';
import type { ChatMessageResponseDto } from '@/server/schemas/chat.schema';

export function useRecordingDetail(recordingId: string) {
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

  const [recording, setRecording] = useState<RecordingDetailDto | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Active Main Tab
  const [activeTab, setActiveTab] = useState<RecordingTabKey>('summary');

  // Speaker rename modal state
  const [renameSpeakerId, setRenameSpeakerId] = useState<string | null>(null);
  const [speakerLabels, setSpeakerLabels] = useState<Record<string, string>>({});

  // Comment Drawer State
  const [isCommentDrawerOpen, setIsCommentDrawerOpen] = useState<boolean>(false);
  const [selectedCommentSegment, setSelectedCommentSegment] = useState<TranscriptSegmentDTO | null>(null);
  const [comments, setComments] = useState<CommentResponse[]>([]);

  // Visual Keyframes State
  const [keyframes, setKeyframes] = useState<VideoKeyframeDTO[]>([]);
  const [isKeyframesLoading, setIsKeyframesLoading] = useState<boolean>(false);

  // Zustand Store Hooks
  const setAudioUrl = usePlayerStore((state) => state.setAudioUrl);

  const shared = useItemDetailShared({
    itemId: recordingId,
    item: recording,
    setItem: setRecording,
    locale,
    t,
    speakerLabels,
    adapter: {
      fetchChatHistory: async (sessionId) => {
        const res = await apiFetch<ApiResponse<ChatMessageResponseDto[]>>(
          `/api/recordings/${recordingId}/chat?session_id=${sessionId}`
        );
        return res?.data || [];
      },
      listSummaries: async () => {
        const res = await apiFetch<ApiResponse<SummaryVersionResponse[]>>(
          `/api/recordings/${recordingId}/summaries`
        );
        return res?.data || [];
      },
      activateSummary: async (versionId) => {
        const res = await apiFetch<ApiResponse<SummaryVersionResponse>>(
          `/api/recordings/${recordingId}/summaries/${versionId}/activate`,
          {
            method: 'PATCH',
          }
        );
        return res?.data;
      },
      updateSummary: async (versionId, payload) => {
        const ownershipToken =
          useTokenStore.getState().getGuestToken(recordingId) || getStoredGuestToken(recordingId);
        const res = await apiFetch<ApiResponse<SummaryVersionResponse>>(
          `/api/recordings/${recordingId}/summaries/${versionId}`,
          {
            method: 'PATCH',
            body: JSON.stringify({
              structured_data: payload.structured_data,
              ...(payload.markdown_content !== undefined
                ? { markdown_content: payload.markdown_content }
                : {}),
              ...(ownershipToken ? { ownership_token: ownershipToken } : {}),
            }),
          }
        );
        return res?.data;
      },
      regenerateSummary: async (payload) => {
        const ownershipToken = useTokenStore.getState().getGuestToken(recordingId);
        const res = await apiFetch<ApiResponse<SummaryVersionResponse>>(
          `/api/recordings/${recordingId}/regenerate`,
          {
            method: 'POST',
            body: JSON.stringify({
              ...payload,
              ownership_token: ownershipToken,
            }),
          }
        );
        return res?.data;
      },
      toggleShare: async (enable) => {
        const res = await apiFetch<ApiResponse<{ is_share_enabled: boolean; share_token?: string }>>(
          `/api/recordings/${recordingId}/share`,
          {
            method: 'PATCH',
            body: JSON.stringify({ is_share_enabled: enable }),
          }
        );
        return res?.data;
      },
    },
  });

  const { hydrateChatSession, hydrateSummaryVersions } = shared;

  // Fetch visual keyframes once completed recording is loaded (degrades gracefully on error/empty)
  const loadedRecordingId = recording?.id;
  const loadedRecordingStatus = recording?.status;
  useEffect(() => {
    if (!loadedRecordingId || loadedRecordingStatus !== RecordingStatus.COMPLETED) return;
    let isMounted = true;
    setIsKeyframesLoading(true);
    apiFetch<ApiResponse<VideoKeyframeDTO[]>>(`/api/recordings/${loadedRecordingId}/keyframes`)
      .then((res) => {
        if (!isMounted) return;
        setKeyframes(Array.isArray(res?.data) ? res.data : []);
      })
      .catch(() => {
        if (!isMounted) return;
        setKeyframes([]);
      })
      .finally(() => {
        if (isMounted) setIsKeyframesLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [loadedRecordingId, loadedRecordingStatus]);

  // Initial recording fetch
  useEffect(() => {
    if (!recordingId) return;

    const isMountedRef = { current: true };
    apiFetch<ApiResponse<RecordingDetailDto>>(`/api/recordings/${recordingId}`)
      .then((res) => {
        if (!isMountedRef.current) return;
        if (!res.data) {
          throw new Error(localeRef.current === 'en' ? 'Recording data not found.' : 'Data rekaman tidak ditemukan.');
        }

        const data = res.data;

        if (data.item_type === ItemType.DOCUMENT) {
          routerRef.current.replace(getDocumentRoute(recordingId, data.status));
          return;
        }

        // If recording is still in pipeline progress, redirect to processing screen
        if (data.status !== RecordingStatus.COMPLETED && data.status !== RecordingStatus.FAILED) {
          routerRef.current.push(`/recordings/${recordingId}/processing`);
          return;
        }

        setRecording(data);

        // Initialize player audio URL
        if (data.audio_url || data.playback_url) {
          setAudioUrl(data.audio_url || data.playback_url || null);
        }

        // Initialize AI Chat context & restore previous session
        hydrateChatSession(isMountedRef);

        // Initialize active summary & version list
        hydrateSummaryVersions(data, isMountedRef);

        // Initialize speaker labels map
        if (data.segments && data.segments.length > 0) {
          const map: Record<string, string> = {};
          for (const s of data.segments) {
            if (s.speaker_label) {
              const currentVal = map[s.speaker_label];
              const isGeneric =
                !currentVal ||
                currentVal.toLowerCase().startsWith('speaker') ||
                currentVal.toLowerCase().startsWith('pembicara');
              const newName = s.speaker_name?.trim();
              const isNewNameReal =
                newName &&
                !newName.toLowerCase().startsWith('speaker') &&
                !newName.toLowerCase().startsWith('pembicara');

              if (isNewNameReal && isGeneric) {
                map[s.speaker_label] = newName;
              } else if (!currentVal) {
                map[s.speaker_label] = s.speaker_name || s.speaker_label;
              }
            }
          }
          setSpeakerLabels(map);
        }

        setIsLoading(false);
      })
      .catch((err: unknown) => {
        if (!isMountedRef.current) return;
        setIsLoading(false);
        const msg =
          err instanceof Error
            ? err.message
            : localeRef.current === 'en'
            ? 'Failed to load recording details.'
            : 'Gagal memuat detail rekaman.';
        setErrorMessage(msg);
      });

    return () => {
      isMountedRef.current = false;
    };
  }, [recordingId, setAudioUrl, hydrateChatSession, hydrateSummaryVersions]);

  // Handle speaker rename
  const handleSaveSpeakerLabel = useCallback(
    async (speakerId: string, newLabel: string) => {
      const updated = { ...speakerLabels, [speakerId]: newLabel };
      setSpeakerLabels(updated);
      setRenameSpeakerId(null);

      if (recording?.analytics_data && typeof recording.analytics_data === 'object') {
        const currentAnalytics = recording.analytics_data as unknown as RecordingAnalyticsDTO;
        if (Array.isArray(currentAnalytics.speakers)) {
          const updatedSpeakers = currentAnalytics.speakers.map((spk) => {
            if (spk.name === speakerId || speakerLabels[speakerId] === spk.name) {
              return { ...spk, name: newLabel };
            }
            return spk;
          });
          setRecording({
            ...recording,
            analytics_data: {
              ...currentAnalytics,
              speakers: updatedSpeakers,
            } as unknown as Record<string, unknown>,
          });
        }
      }

      try {
        await apiFetch(`/api/recordings/${recordingId}/speakers`, {
          method: 'PUT',
          body: JSON.stringify({ speakers: updated }),
        });
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : localeRef.current === 'en'
            ? 'Failed to save speaker label'
            : 'Gagal menyimpan nama pembicara';
        toast.error(msg);
      }
    },
    [recording, recordingId, speakerLabels]
  );

  // Handle comment creation
  const handleCreateComment = useCallback(
    (payload: CreateCommentRequest) => {
      const members = useWorkspaceStore.getState().members;
      const mentions = (payload.mentioned_user_ids || []).map((uid) => {
        const m = members.find((x) => x.user_id === uid);
        return {
          id: `mention-${uid}-${Date.now()}`,
          user_id: uid,
          full_name: m?.full_name,
          email: m?.email,
        };
      });

      const newComment: CommentResponse = {
        id: `comment-${Date.now()}`,
        recording_id: recordingId,
        user_id: 'current-user',
        author_name: payload.author_name || 'Anda',
        comment_text: payload.comment_text,
        timestamp_sec: payload.timestamp_sec,
        segment_id: payload.segment_id,
        selected_text: payload.selected_text,
        mentions: mentions.length > 0 ? mentions : undefined,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      setComments((prev) => [newComment, ...prev]);
    },
    [recordingId]
  );

  // Handle replying to comment
  const handleReplyComment = useCallback(
    (parentId: string, payload: CreateCommentRequest) => {
      const members = useWorkspaceStore.getState().members;
      const mentions = (payload.mentioned_user_ids || []).map((uid) => {
        const m = members.find((x) => x.user_id === uid);
        return {
          id: `mention-${uid}-${Date.now()}`,
          user_id: uid,
          full_name: m?.full_name,
          email: m?.email,
        };
      });

      const reply: CommentResponse = {
        id: `reply-${Date.now()}`,
        recording_id: recordingId,
        user_id: 'current-user',
        author_name: payload.author_name || 'Anda',
        comment_text: payload.comment_text,
        timestamp_sec: payload.timestamp_sec,
        parent_id: parentId,
        mentions: mentions.length > 0 ? mentions : undefined,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      setComments((prev) =>
        prev.map((c) => {
          if (c.id === parentId) {
            return {
              ...c,
              replies: [...(c.replies || []), reply],
            };
          }
          return c;
        })
      );
    },
    [recordingId]
  );

  // Handle saving segment text inline
  const handleSaveSegmentText = useCallback(
    async (segmentId: string, newText: string) => {
      if (!recordingId) return;

      const ownershipToken = getStoredGuestToken(recordingId);

      try {
        await apiFetch(`/api/recordings/${recordingId}/segments/${segmentId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            text: newText,
            ownership_token: ownershipToken,
          }),
        });

        setRecording((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            segments: (prev.segments || []).map((seg) =>
              seg.id === segmentId ? { ...seg, text: newText } : seg
            ),
          };
        });

        toast.success('Transkrip berhasil diperbarui');
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Gagal memperbarui segmen';
        toast.error(msg);
        throw err;
      }
    },
    [recordingId]
  );

  return {
    recording,
    isLoading,
    errorMessage,
    activeTab,
    setActiveTab,
    speakerLabels,
    renameSpeakerId,
    setRenameSpeakerId,
    handleSaveSpeakerLabel,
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
    isLoggedIn: shared.isLoggedIn,
    isClaiming: shared.isClaiming,
    handleManualClaim: shared.handleManualClaim,
    canExportPdf: shared.canExportPdf,
    comments,
    keyframes,
    isKeyframesLoading,
    isCommentDrawerOpen,
    setIsCommentDrawerOpen,
    selectedCommentSegment,
    setSelectedCommentSegment,
    handleCreateComment,
    handleReplyComment,
    handleSaveSegmentText,
  };
}

