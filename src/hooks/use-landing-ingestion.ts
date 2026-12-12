import { useState, useCallback, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { TemplateKey, DefaultTemplateKey } from '@/server/constants/template.constant';
import { LanguageOption } from '@/server/constants/recording.constant';
import { useTokenStore } from '@/stores/token.store';
import { useAuthStore } from '@/stores/auth.store';
import { useMeetingBotStore } from '@/stores/meeting-bot.store';
import { apiFetch, ApiClientError, uploadToStorageWithProgress } from '@/lib';
import { useTranslation } from '@/locales';
import { ApiResponse } from '@/server/dtos/response.dto';
import {
  PresignUploadResponseDto,
  RecordingUploadResponseDto,
} from '@/server/schemas/recording.schema';

export type IngestionTabKey = 'upload' | 'url' | 'record' | 'bot';

export function useLandingIngestion() {
  const router = useRouter();
  const { t, locale } = useTranslation();
  const [activeTab, setActiveTab] = useState<IngestionTabKey>('upload');
  const [isUrlImporting, setIsUrlImporting] = useState(false);
  const [quotaExhausted, setQuotaExhausted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const currentUser = useAuthStore((state) => state.user);

  const addGuestToken = useTokenStore((state) => state.addGuestToken);
  const ensureAnonSession = useTokenStore((state) => state.ensureAnonSession);
  const activeBotSession = useMeetingBotStore((state) => state.activeSession);
  const systemCapabilities = useMeetingBotStore((state) => state.systemCapabilities);
  const isLoadingCapabilities = useMeetingBotStore((state) => state.isLoadingCapabilities);
  const fetchCapabilities = useMeetingBotStore((state) => state.fetchCapabilities);
  const hasFetchedCapabilitiesRef = useRef(false);

  useEffect(() => {
    if (systemCapabilities || isLoadingCapabilities || hasFetchedCapabilitiesRef.current) {
      return;
    }
    hasFetchedCapabilitiesRef.current = true;
    fetchCapabilities();
  }, [systemCapabilities, isLoadingCapabilities, fetchCapabilities]);

  const defaultMaxFileSizeMB = systemCapabilities?.default_max_file_size_mb ?? 100;
  const guestMaxFileSizeMB = systemCapabilities?.guest_max_file_size_mb ?? 100;
  const maxUploadSizeMB = currentUser
    ? (currentUser.max_file_size_mb ?? defaultMaxFileSizeMB)
    : guestMaxFileSizeMB;
  const maxLinkImportSizeMB = systemCapabilities?.max_link_import_size_mb ?? 2048;

  /**
   * Complete 3-step file upload flow (Presign -> Direct PUT -> Confirm Upload).
   */
  const handleUploadFile = useCallback(
    async (
      file: File,
      options: {
        title: string;
        templateCategory: TemplateKey;
        sourceLanguage?: string;
        outputLanguage?: string;
        targetAudience?: string;
        onProgress?: (percent: number) => void;
      }
    ): Promise<{ id: string; ownershipToken?: string }> => {
      setErrorMessage(null);
      setQuotaExhausted(false);

      try {
        // Step 0: Ensure anonymous handshake session
        await ensureAnonSession();
        options.onProgress?.(10);

        // Step 1: Request presigned upload URL from BFF
        const presignRes = await apiFetch<ApiResponse<PresignUploadResponseDto>>(
          '/api/recordings/presign',
          {
            method: 'POST',
            body: JSON.stringify({
              filename: file.name,
              content_type: file.type || 'audio/mpeg',
            }),
          }
        );

        if (!presignRes.data) {
          throw new Error(
            locale === 'en'
              ? 'Failed to obtain file upload URL.'
              : 'Gagal mendapatkan URL unggahan berkas.'
          );
        }

        const { upload_url, object_key } = presignRes.data;

        // Step 2: Upload binary file directly to S3 with real-time progress & timeout
        await uploadToStorageWithProgress(upload_url, file, {
          contentType: file.type || 'audio/mpeg',
          proxyUrl: '/api/recordings/proxy-upload',
          onProgress: (pct) => {
            options.onProgress?.(Math.round(15 + pct * 0.75));
          },
        });

        options.onProgress?.(95);

        // Step 3: Confirm upload with BFF
        const uploadRes = await apiFetch<ApiResponse<RecordingUploadResponseDto>>(
          '/api/recordings/upload',
          {
            method: 'POST',
            body: JSON.stringify({
              filename: file.name,
              object_key,
              title: options.title || file.name.replace(/\.[^/.]+$/, ''),
              template: options.templateCategory || DefaultTemplateKey,
              source_language: options.sourceLanguage || LanguageOption.AUTO,
              output_language: options.outputLanguage || LanguageOption.AUTO,
              ...(options.targetAudience ? { target_audience: options.targetAudience } : {}),
              file_size_bytes: file.size,
            }),
          }
        );

        if (!uploadRes.data) {
          throw new Error(
            locale === 'en'
              ? 'Failed to create recording record.'
              : 'Gagal membuat data rekaman.'
          );
        }

        const recording = uploadRes.data;

        // Store guest ownership token in Zustand store if present
        if (recording.ownership_token) {
          addGuestToken({
            id: recording.id,
            ownership_token: recording.ownership_token,
            title: recording.title,
            created_at: recording.created_at,
          });
        }

        return {
          id: recording.id,
          ownershipToken: recording.ownership_token ?? undefined,
        };
      } catch (err: unknown) {
        if (err instanceof ApiClientError && err.status === 429) {
          setQuotaExhausted(true);
          setErrorMessage(
            locale === 'en'
              ? 'Daily quota limit reached. Please sign in or register for unlimited quota.'
              : 'Batas kuota harian tercapai. Silakan masuk atau daftar untuk kuota tanpa batas.'
          );
        } else {
          const msg =
            err instanceof Error
              ? err.message
              : locale === 'en'
              ? 'Failed to process file upload.'
              : 'Gagal memproses unggahan berkas.';
          setErrorMessage(msg);
        }
        throw err;
      }
    },
    [addGuestToken, ensureAnonSession, locale]
  );

  /**
   * Navigate to pipeline progress page upon successful upload.
   */
  const handleUploadComplete = useCallback(
    (recordingId: string) => {
      router.push(`/recordings/${recordingId}/processing`);
    },
    [router]
  );

  /**
   * Handle direct media URL import.
   */
  const handleUrlImport = useCallback(
    async (values: {
      url: string;
      title?: string;
      templateCategory: TemplateKey;
      language?: string;
      sourceLanguage?: string;
      outputLanguage?: string;
      targetAudience?: string;
    }) => {
      setErrorMessage(null);
      setQuotaExhausted(false);
      setIsUrlImporting(true);

      try {
        // Step 0: Ensure anonymous handshake session
        await ensureAnonSession();

        const res = await apiFetch<ApiResponse<RecordingUploadResponseDto>>(
          '/api/recordings/import-url',
          {
            method: 'POST',
            body: JSON.stringify({
              url: values.url,
              title: values.title,
              template: values.templateCategory,
              language: values.language,
              source_language: values.sourceLanguage || values.language || LanguageOption.AUTO,
              output_language: values.outputLanguage || LanguageOption.AUTO,
              ...(values.targetAudience ? { target_audience: values.targetAudience } : {}),
            }),
          }
        );

        if (!res.data) {
          throw new Error(
            locale === 'en'
              ? 'Failed to import recording from URL.'
              : 'Gagal mengimpor data rekaman dari URL.'
          );
        }

        const recording = res.data;

        if (recording.ownership_token) {
          addGuestToken({
            id: recording.id,
            ownership_token: recording.ownership_token,
            title: recording.title,
            created_at: recording.created_at,
          });
        }

        router.push(`/recordings/${recording.id}/processing`);
      } catch (err: unknown) {
        if (err instanceof ApiClientError && err.status === 429) {
          setQuotaExhausted(true);
          setErrorMessage(
            locale === 'en'
              ? 'Daily quota limit reached. Please sign in or register for unlimited quota.'
              : 'Batas kuota harian tercapai. Silakan masuk atau daftar untuk kuota tanpa batas.'
          );
        } else {
          const msg =
            err instanceof Error
              ? err.message
              : locale === 'en'
              ? 'Failed to import audio from URL.'
              : 'Gagal mengimpor audio dari URL.';
          setErrorMessage(msg);
        }
      } finally {
        setIsUrlImporting(false);
      }
    },
    [addGuestToken, ensureAnonSession, locale, router]
  );

  /**
   * Handle browser live recording processing.
   */
  const handleProcessLiveRecording = useCallback(
    async (
      audioBlob: Blob,
      _durationSeconds?: number,
      options?: { title?: string; templateCategory?: TemplateKey }
    ) => {
      const prefix = locale === 'en' ? 'voice-recording' : 'rekaman-suara';
      const file = new File(
        [audioBlob],
        `${prefix}-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.webm`,
        { type: audioBlob.type || 'audio/webm' }
      );

      const result = await handleUploadFile(file, {
        title: options?.title || t('landing.tabs.record'),
        templateCategory: options?.templateCategory || DefaultTemplateKey,
      });

      handleUploadComplete(result.id);
    },
    [handleUploadComplete, handleUploadFile, locale, t]
  );

  return {
    t,
    locale,
    activeTab,
    setActiveTab,
    isUrlImporting,
    quotaExhausted,
    errorMessage,
    currentUser,
    activeBotSession,
    maxUploadSizeMB,
    maxLinkImportSizeMB,
    handleUploadFile,
    handleUploadComplete,
    handleUrlImport,
    handleProcessLiveRecording,
  };
}

