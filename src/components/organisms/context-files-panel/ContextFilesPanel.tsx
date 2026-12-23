'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  FileText,
  Upload,
  Link2,
  Download,
  Trash2,
  Loader2,
  ExternalLink,
  AlertCircle,
  Paperclip,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/atoms/button';
import { Badge } from '@/components/atoms/badge';
import { formatFileSize } from '@/components/organisms/upload-dropzone';
import {
  listRecordingAttachments,
  attachNewDocument,
  detachDocument,
  getDocumentDownloadUrl,
} from '@/lib/documents-api';
import { RecordingStatus } from '@/server/constants/recording.constant';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { useTranslation } from '@/locales';
import { cn } from '@/lib/utils';
import { LinkDocumentDialog } from './LinkDocumentDialog';
import type { RecordingAttachmentItem } from '@/server/dtos/document.dto';

const ALLOWED_DOCUMENT_EXTENSIONS = ['.pdf', '.docx', '.txt', '.md'] as const;
const GUEST_MAX_FILE_SIZE_MB = 5;
const AUTH_MAX_FILE_SIZE_MB = 20;
const GUEST_MAX_ATTACHMENTS = 1;
const PROCESSING_POLL_INTERVAL_MS = 3000;
const MAX_POLL_ATTEMPTS = 20;

const PROCESSING_STATUSES = new Set<string>([
  RecordingStatus.PENDING,
  RecordingStatus.QUEUED,
  RecordingStatus.VALIDATING,
  RecordingStatus.EXTRACTING,
  RecordingStatus.TRANSCRIBING,
  RecordingStatus.SUMMARIZING,
  RecordingStatus.INDEXING,
]);

function getAttachmentDocId(att: RecordingAttachmentItem): string {
  return att.document_id || att.id;
}

function isAllowedDocumentFile(filename: string): boolean {
  const lower = filename.toLowerCase();
  return ALLOWED_DOCUMENT_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

function isProcessingStatus(status?: string): boolean {
  if (!status) return false;
  return PROCESSING_STATUSES.has(status.toUpperCase());
}

function getStatusBadgeClass(status?: string): string {
  const normalized = (status || '').toUpperCase();
  if (normalized === RecordingStatus.COMPLETED) {
    return 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20 dark:text-emerald-400';
  }
  if (normalized === RecordingStatus.FAILED) {
    return 'bg-destructive/10 text-destructive border-destructive/20';
  }
  if (isProcessingStatus(normalized)) {
    return 'bg-amber-500/10 text-amber-600 border-amber-500/20 dark:text-amber-400';
  }
  return 'bg-secondary text-secondary-foreground';
}

export interface ContextFilesPanelProps {
  recordingId: string;
  isGuest?: boolean;
  ownershipToken?: string;
  canWrite?: boolean;
  onAttachmentsChange?: (attachments: RecordingAttachmentItem[]) => void;
  className?: string;
}

export const ContextFilesPanel: React.FC<ContextFilesPanelProps> = ({
  recordingId,
  isGuest = false,
  ownershipToken,
  canWrite: canWriteProp,
  onAttachmentsChange,
  className,
}) => {
  const { t } = useTranslation();
  const activeWorkspace = useWorkspaceStore((s) => s.activeWorkspace);
  const isViewer = (activeWorkspace?.role ?? '').toUpperCase() === 'VIEWER';
  const canWrite = canWriteProp !== undefined ? canWriteProp : isGuest || !isViewer;

  const [attachments, setAttachments] = useState<RecordingAttachmentItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [detachingId, setDetachingId] = useState<string | null>(null);
  const [isLinkDialogOpen, setIsLinkDialogOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pollAttemptsRef = useRef(0);
  const onAttachmentsChangeRef = useRef(onAttachmentsChange);

  useEffect(() => {
    onAttachmentsChangeRef.current = onAttachmentsChange;
  }, [onAttachmentsChange]);

  const updateAttachments = useCallback((next: RecordingAttachmentItem[]) => {
    setAttachments(next);
    onAttachmentsChangeRef.current?.(next);
  }, []);

  const fetchAttachments = useCallback(
    async (showLoader: boolean) => {
      if (!recordingId) return;
      if (showLoader) {
        setIsLoading(true);
        setLoadError(null);
      }
      try {
        const items = await listRecordingAttachments(recordingId, ownershipToken);
        updateAttachments(items);
        setLoadError(null);
      } catch (err) {
        if (showLoader) {
          const message =
            err instanceof Error ? err.message : t('documents.contextFiles.loadError');
          setLoadError(message);
        }
      } finally {
        if (showLoader) {
          setIsLoading(false);
        }
      }
    },
    [recordingId, ownershipToken, updateAttachments, t]
  );

  useEffect(() => {
    pollAttemptsRef.current = 0;
    void fetchAttachments(true);
  }, [fetchAttachments]);

  const hasProcessingAttachment = useMemo(
    () => attachments.some((att) => isProcessingStatus(att.status)),
    [attachments]
  );

  useEffect(() => {
    if (!hasProcessingAttachment || pollAttemptsRef.current >= MAX_POLL_ATTEMPTS) {
      return;
    }

    const timer = setTimeout(() => {
      pollAttemptsRef.current += 1;
      void fetchAttachments(false);
    }, PROCESSING_POLL_INTERVAL_MS);

    return () => clearTimeout(timer);
  }, [hasProcessingAttachment, attachments, fetchAttachments]);

  const maxFileSizeMb = isGuest ? GUEST_MAX_FILE_SIZE_MB : AUTH_MAX_FILE_SIZE_MB;
  const isGuestLimitReached = isGuest && attachments.length >= GUEST_MAX_ATTACHMENTS;

  const attachedDocumentIds = useMemo(
    () => new Set(attachments.map((att) => getAttachmentDocId(att))),
    [attachments]
  );

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (isGuestLimitReached) {
      toast.error(t('documents.contextFiles.guestLimitReached'));
      return;
    }

    if (!isAllowedDocumentFile(file.name)) {
      toast.error(t('documents.contextFiles.invalidFileType'));
      return;
    }

    if (file.size > maxFileSizeMb * 1024 * 1024) {
      toast.error(
        t('documents.contextFiles.fileTooLarge', { size: String(maxFileSizeMb) })
      );
      return;
    }

    setIsUploading(true);
    try {
      const created = await attachNewDocument(recordingId, {
        file,
        ownership_token: ownershipToken,
      });
      pollAttemptsRef.current = 0;
      const docId = getAttachmentDocId(created);
      const next = [...attachments.filter((item) => getAttachmentDocId(item) !== docId), created];
      updateAttachments(next);
      toast.success(t('documents.contextFiles.attachedSuccess'));
    } catch (err) {
      const message =
        err instanceof Error ? err.message : t('documents.contextFiles.attachError');
      toast.error(message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownload = async (att: RecordingAttachmentItem) => {
    const docId = getAttachmentDocId(att);
    setDownloadingId(docId);
    try {
      const res = await getDocumentDownloadUrl(docId, ownershipToken);
      if (res?.download_url) {
        window.open(res.download_url, '_blank', 'noopener,noreferrer');
      }
    } catch {
      toast.error(t('documents.contextFiles.downloadError'));
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDetach = async (att: RecordingAttachmentItem) => {
    const docId = getAttachmentDocId(att);
    setDetachingId(docId);
    try {
      await detachDocument(recordingId, docId, ownershipToken);
      const next = attachments.filter((item) => getAttachmentDocId(item) !== docId);
      updateAttachments(next);
      toast.success(t('documents.contextFiles.detachedSuccess'));
    } catch (err) {
      const message =
        err instanceof Error ? err.message : t('documents.contextFiles.detachError');
      toast.error(message);
    } finally {
      setDetachingId(null);
    }
  };

  const handleLinkedDocument = (linked: RecordingAttachmentItem) => {
    pollAttemptsRef.current = 0;
    const docId = getAttachmentDocId(linked);
    const next = [...attachments.filter((item) => getAttachmentDocId(item) !== docId), linked];
    updateAttachments(next);
  };

  return (
    <section
      data-testid="context-files-panel"
      className={cn(
        'rounded-2xl border border-border/70 bg-card p-5 space-y-5 shadow-sm',
        className
      )}
    >
      {/* Header & Action Controls */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Paperclip className="w-4 h-4 text-primary" />
            <h3 className="text-base font-bold text-foreground">
              {t('documents.contextFiles.title')}
            </h3>
          </div>
          <p className="text-xs text-muted-foreground">
            {t('documents.contextFiles.subtitle')}
          </p>
        </div>

        {canWrite && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <input
              ref={fileInputRef}
              data-testid="context-file-input"
              type="file"
              accept={ALLOWED_DOCUMENT_EXTENSIONS.join(',')}
              onChange={(e) => void handleFileChange(e)}
              className="hidden"
            />

            <Button
              type="button"
              size="sm"
              data-testid="upload-context-file-btn"
              disabled={isUploading || isGuestLimitReached}
              onClick={() => fileInputRef.current?.click()}
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                  {t('documents.contextFiles.uploading')}
                </>
              ) : (
                <>
                  <Upload className="w-3.5 h-3.5 mr-1.5" />
                  {t('documents.contextFiles.attachNew')}
                </>
              )}
            </Button>

            {!isGuest && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                data-testid="link-existing-doc-btn"
                disabled={isUploading}
                onClick={() => setIsLinkDialogOpen(true)}
              >
                <Link2 className="w-3.5 h-3.5 mr-1.5" />
                {t('documents.contextFiles.linkExisting')}
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Size / Guest Limit / Folder Hints */}
      {canWrite && (
        <div className="flex flex-col gap-1 text-xs text-muted-foreground bg-muted/40 rounded-lg px-3 py-2 border border-border/50">
          {isGuest ? (
            <>
              <span data-testid="guest-limit-hint">
                {isGuestLimitReached
                  ? t('documents.contextFiles.guestLimitReached')
                  : t('documents.contextFiles.guestLimitHint')}
              </span>
            </>
          ) : (
            <>
              <span data-testid="auth-max-size-hint">
                {t('documents.contextFiles.maxSizeHint', {
                  size: String(AUTH_MAX_FILE_SIZE_MB),
                })}
              </span>
              <span data-testid="auth-folder-note">
                {t('documents.contextFiles.authenticatedFolderNote')}
              </span>
            </>
          )}
        </div>
      )}

      {/* Attachments List */}
      {isLoading && (
        <div
          data-testid="context-files-loading"
          className="flex items-center justify-center py-8 gap-2 text-sm text-muted-foreground"
        >
          <Loader2 className="w-4 h-4 animate-spin text-primary" />
          <span>{t('documents.contextFiles.loading')}</span>
        </div>
      )}

      {!isLoading && loadError && (
        <div
          data-testid="context-files-error"
          className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 rounded-lg px-3 py-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      {!isLoading && !loadError && attachments.length === 0 && (
        <div
          data-testid="context-files-empty"
          className="text-center py-8 px-4 rounded-xl border border-dashed border-border/70 bg-muted/20"
        >
          <FileText className="w-8 h-8 text-muted-foreground/60 mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">{t('documents.contextFiles.empty')}</p>
        </div>
      )}

      {!isLoading && !loadError && attachments.length > 0 && (
        <ul data-testid="context-files-list" className="space-y-2.5">
          {attachments.map((att) => {
            const docId = getAttachmentDocId(att);
            const displayTitle = att.title || att.original_filename;
            const isDownloading = downloadingId === docId;
            const isDetaching = detachingId === docId;
            const processing = isProcessingStatus(att.status);

            return (
              <li
                key={docId}
                data-testid={`context-file-item-${docId}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-border/70 bg-background/60 hover:bg-muted/30 transition-colors"
              >
                <div className="flex items-start sm:items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {!isGuest ? (
                        <Link
                          href={`/documents/${docId}`}
                          data-testid={`context-file-link-${docId}`}
                          className="text-sm font-semibold text-foreground hover:text-primary inline-flex items-center gap-1 truncate"
                        >
                          <span className="truncate">{displayTitle}</span>
                          <ExternalLink className="w-3 h-3 shrink-0 opacity-70" />
                        </Link>
                      ) : (
                        <span
                          data-testid={`context-file-title-${docId}`}
                          className="text-sm font-semibold text-foreground truncate"
                        >
                          {displayTitle}
                        </span>
                      )}

                      {att.status && (
                        <Badge
                          variant="outline"
                          data-testid={`context-file-status-${docId}`}
                          className={cn('text-[11px] font-medium', getStatusBadgeClass(att.status))}
                        >
                          {processing && <Loader2 className="w-3 h-3 mr-1 animate-spin" />}
                          {att.status}
                        </Badge>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      {att.original_filename && att.original_filename !== displayTitle && (
                        <span className="truncate">{att.original_filename}</span>
                      )}
                      {typeof att.file_size_bytes === 'number' && att.file_size_bytes > 0 && (
                        <span data-testid={`context-file-size-${docId}`}>
                          {formatFileSize(att.file_size_bytes)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    data-testid={`download-context-file-btn-${docId}`}
                    disabled={isDownloading}
                    onClick={() => void handleDownload(att)}
                  >
                    {isDownloading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5 mr-1.5" />
                    )}
                    {!isDownloading && t('documents.contextFiles.download')}
                  </Button>

                  {canWrite && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      data-testid={`detach-context-file-btn-${docId}`}
                      disabled={isDetaching}
                      onClick={() => void handleDetach(att)}
                      className="text-destructive hover:text-destructive hover:bg-destructive/10"
                    >
                      {isDetaching ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="w-3.5 h-3.5 mr-1.5" />
                      )}
                      {isDetaching
                        ? t('documents.contextFiles.detaching')
                        : t('documents.contextFiles.detach')}
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {!isGuest && canWrite && (
        <LinkDocumentDialog
          open={isLinkDialogOpen}
          onOpenChange={setIsLinkDialogOpen}
          recordingId={recordingId}
          attachedDocumentIds={attachedDocumentIds}
          onLinked={handleLinkedDocument}
        />
      )}
    </section>
  );
};
