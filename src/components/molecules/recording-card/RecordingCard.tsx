'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { RecordingListItemDTO } from '@/server/dtos/recording.dto';
import { FolderDTO } from '@/server/dtos/workspace.dto';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { RecordingStatus, ItemType, getDocumentRoute } from '@/server/constants/recording.constant';
import { formatTime } from '@/lib/time';
import { Badge } from '@/components/atoms/badge';
import { StatusPill } from '@/components/molecules/status-pill';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/atoms/dropdown-menu';
import {
  Calendar,
  Clock,
  MoreVertical,
  ExternalLink,
  Share2,
  Trash2,
  Folder,
  FileAudio,
  FileText,
} from 'lucide-react';
import { useTranslation } from '@/locales';

export interface RecordingCardProps {
  recording: RecordingListItemDTO;
  onShare?: (recording: RecordingListItemDTO) => void;
  onDelete?: (recording: RecordingListItemDTO) => void;
  onMoveFolder?: (recording: RecordingListItemDTO) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
}

export const templateLabels: Record<string, string> = {
  GENERAL: 'Executive Brief',
  MOM: 'Notulen Rapat (MoM)',
  MOM_SIMPLE: 'Minutes of Meeting (Ringkas)',
  '1_ON_1': '1-on-1 Review',
  DAILY_STANDUP: 'Daily Standup',
  TECH_REVIEW: 'Tech Architecture',
  SALES_DISCOVERY: 'Sales Discovery',
  INTERVIEW: 'Interview Scorecard',
  PODCAST: 'Podcast & Talkshow',
  LECTURE: 'Lecture & Webinar',
  MUSIC_LYRICS: 'Music Lyrics',
  RESEARCH_DEEPDIVE: 'Research Deep Dive',
};

export const enTemplateLabels: Record<string, string> = {
  GENERAL: 'Executive Brief',
  MOM: 'Minutes of Meeting (MoM)',
  MOM_SIMPLE: 'Minutes of Meeting (Simple)',
  '1_ON_1': '1-on-1 Review',
  DAILY_STANDUP: 'Daily Standup',
  TECH_REVIEW: 'Tech Architecture',
  SALES_DISCOVERY: 'Sales Discovery',
  INTERVIEW: 'Interview Scorecard',
  PODCAST: 'Podcast & Talkshow',
  LECTURE: 'Lecture & Webinar',
  MUSIC_LYRICS: 'Music Lyrics',
  RESEARCH_DEEPDIVE: 'Research Deep Dive',
};

export function getStatusPillConfig(status: string): {
  label: string;
  status: 'online' | 'busy' | 'offline' | 'warning';
} {
  switch (status) {
    case RecordingStatus.COMPLETED:
      return { label: 'Selesai', status: 'online' };
    case RecordingStatus.FAILED:
      return { label: 'Gagal', status: 'warning' };
    case RecordingStatus.QUEUED:
      return { label: 'Antrean', status: 'offline' };
    case RecordingStatus.PENDING:
      return { label: 'Tertunda', status: 'offline' };
    default:
      return { label: 'Memproses', status: 'busy' };
  }
}

export const RecordingCard: React.FC<RecordingCardProps> = ({
  recording,
  onShare,
  onDelete,
  onMoveFolder,
  open,
  onOpenChange,
  className = '',
}) => {
  const { t, locale } = useTranslation();
  const folders = useWorkspaceStore((state) => state.folders);

  const resolvedFolderName = useMemo(() => {
    if (recording.folder_name) {
      return recording.folder_name;
    }
    if (!recording.folder_id || !Array.isArray(folders)) return null;
    const findInTree = (list: FolderDTO[]): string | null => {
      for (const f of list) {
        if (f.id === recording.folder_id) return f.name;
        if (f.children && f.children.length > 0) {
          const found = findInTree(f.children);
          if (found) return found;
        }
      }
      return null;
    };
    return findInTree(folders);
  }, [recording.folder_name, recording.folder_id, folders]);

  const rawPillConfig = getStatusPillConfig(recording.status);
  const pillConfig = {
    label:
      locale === 'en'
        ? recording.status === RecordingStatus.COMPLETED
          ? t('dashboard.statusLabels.completed')
          : recording.status === RecordingStatus.FAILED
          ? t('dashboard.statusLabels.failed')
          : recording.status === RecordingStatus.QUEUED
          ? t('dashboard.statusLabels.queued')
          : t('dashboard.statusLabels.processing')
        : rawPillConfig.label,
    status: rawPillConfig.status,
  };
  const templateName =
    locale === 'en'
      ? enTemplateLabels[recording.selected_template] || templateLabels[recording.selected_template] || recording.selected_template
      : templateLabels[recording.selected_template] || recording.selected_template;
  const fileSizeDisplay =
    recording.file_size_bytes > 0
      ? `${(recording.file_size_bytes / (1024 * 1024)).toFixed(1)} MB`
      : '-';

  const formattedDate = new Date(recording.created_at).toLocaleDateString(
    locale === 'en' ? 'en-US' : 'id-ID',
    {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }
  );

  const isDocument = recording.item_type === ItemType.DOCUMENT;
  const detailHref = isDocument
    ? getDocumentRoute(recording.id, recording.status)
    : `/recordings/${recording.id}`;

  return (
    <div
      data-testid={`recording-card-${recording.id}`}
      className={`group bg-card text-card-foreground rounded-2xl border border-border hover:border-primary/60 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between p-5 relative overflow-hidden ${className}`}
    >
      {/* Top Header: Template, Document Badge, Folder & Menu */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-1.5 flex-wrap min-w-0">
          <Badge
            variant="secondary"
            className="text-[11px] font-semibold bg-primary/10 text-primary border border-primary/20"
          >
            {templateName}
          </Badge>

          {isDocument && (
            <Badge
              variant="outline"
              data-testid={`recording-type-badge-${recording.id}`}
              className="text-[11px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 flex items-center gap-1"
            >
              <FileText className="w-3 h-3 shrink-0" />
              <span>{t('dashboard.badges.document')}</span>
            </Badge>
          )}

          {resolvedFolderName && (
            <Badge
              variant="outline"
              data-testid={`recording-folder-badge-${recording.id}`}
              className="text-[11px] font-medium bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30 flex items-center gap-1"
            >
              <Folder className="w-3 h-3 text-amber-500 shrink-0" />
              <span className="truncate max-w-[120px]">{resolvedFolderName}</span>
            </Badge>
          )}
        </div>

        <DropdownMenu open={open} onOpenChange={onOpenChange}>
          <DropdownMenuTrigger
            aria-label={`Menu pilihan untuk ${recording.title}`}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors focus:outline-none"
          >
            <MoreVertical className="w-4 h-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44 border-border bg-popover text-popover-foreground">
            <DropdownMenuItem asChild>
              <Link
                href={detailHref}
                className="flex items-center gap-2 cursor-pointer text-foreground hover:bg-muted"
              >
                <ExternalLink className="w-4 h-4 text-muted-foreground" />
                <span>{t('dashboard.table.viewDetail')}</span>
              </Link>
            </DropdownMenuItem>
            {onShare && (
              <DropdownMenuItem
                onClick={() => onShare(recording)}
                className="flex items-center gap-2 cursor-pointer text-foreground hover:bg-muted"
              >
                <Share2 className="w-4 h-4 text-muted-foreground" />
                <span>{t('dashboard.table.share')}</span>
              </DropdownMenuItem>
            )}
            {onMoveFolder && (
              <DropdownMenuItem
                onClick={() => onMoveFolder(recording)}
                className="flex items-center gap-2 cursor-pointer text-foreground hover:bg-muted"
              >
                <Folder className="w-4 h-4 text-muted-foreground" />
                <span>Move to Folder</span>
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator className="bg-border" />
            {onDelete && (
              <DropdownMenuItem
                onClick={() => onDelete(recording)}
                className="flex items-center gap-2 text-destructive focus:text-destructive hover:bg-destructive/10 cursor-pointer"
              >
                <Trash2 className="w-4 h-4 text-destructive" />
                <span>{t('dashboard.table.delete')}</span>
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Main Info */}
      <div className="space-y-1.5 mb-4 flex-1 min-w-0">
        <Link
          href={detailHref}
          className="font-bold text-foreground group-hover:text-primary transition-colors line-clamp-2 text-base leading-snug"
        >
          {recording.title || recording.original_filename}
        </Link>
        <div className="text-xs text-muted-foreground flex items-center gap-1.5 min-w-0">
          {isDocument ? (
            <FileText className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          ) : (
            <FileAudio className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
          )}
          <span className="truncate" title={recording.original_filename}>
            {recording.original_filename}
          </span>
          <span className="shrink-0 text-muted-foreground/60">•</span>
          <span className="shrink-0 whitespace-nowrap font-medium">{fileSizeDisplay}</span>
        </div>
      </div>

      {/* Metadata footer */}
      <div className="pt-3 border-t border-border/80 flex flex-wrap items-center justify-between text-xs text-muted-foreground gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <span className="inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap">
            <Calendar className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            <span>{formattedDate}</span>
          </span>
          {(!isDocument || recording.duration_seconds > 0) && (
            <span className="inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap">
              <Clock className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
              <span>{formatTime(recording.duration_seconds)}</span>
            </span>
          )}
        </div>

        <div className="shrink-0">
          <StatusPill label={pillConfig.label} status={pillConfig.status} />
        </div>
      </div>
    </div>
  );
};
