'use client';

import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Clock,
  Expand,
  Images,
  Monitor,
  Play,
  Presentation,
  Search,
  User,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/locales';
import { Badge } from '@/components/atoms/badge';
import { Button } from '@/components/atoms/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/atoms/dialog';
import { Input } from '@/components/atoms/input';
import { Skeleton } from '@/components/atoms/skeleton';

export type KeyframeCueType =
  | 'SLIDE'
  | 'SCREEN_SHARE'
  | 'ACTIVE_SPEAKER'
  | 'DEMO_ACTION';

export type KeyframeCueFilter = 'ALL' | KeyframeCueType;

export interface VideoKeyframeItem {
  id: string;
  timestamp_seconds: number;
  timestamp_formatted: string;
  s3_image_url: string;
  cue_type: KeyframeCueType | string;
  title: string;
  extracted_text: string;
  visual_summary: string;
  confidence: number;
  sequence_order: number;
}

export interface VisualKeyframesGalleryProps {
  keyframes: VideoKeyframeItem[];
  isLoading?: boolean;
  currentTime?: number;
  onSeek?: (timestampSec: number) => void;
  className?: string;
}

const CUE_FILTERS: readonly KeyframeCueFilter[] = [
  'ALL',
  'SLIDE',
  'SCREEN_SHARE',
  'ACTIVE_SPEAKER',
  'DEMO_ACTION',
];

const CUE_BADGE_STYLES: Record<string, string> = {
  SLIDE: 'bg-primary/15 text-primary border-primary/30',
  SCREEN_SHARE: 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30',
  ACTIVE_SPEAKER: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
  DEMO_ACTION: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
};

const OCR_PREVIEW_THRESHOLD = 140;

function getCueBadgeClassName(cueType: string): string {
  return CUE_BADGE_STYLES[cueType] ?? 'bg-muted text-muted-foreground border-border';
}

function getCueIcon(cueType: string): React.ReactNode {
  switch (cueType) {
    case 'SLIDE':
      return <Presentation className="h-3 w-3" />;
    case 'SCREEN_SHARE':
      return <Monitor className="h-3 w-3" />;
    case 'ACTIVE_SPEAKER':
      return <User className="h-3 w-3" />;
    case 'DEMO_ACTION':
      return <Play className="h-3 w-3" />;
    default:
      return <Images className="h-3 w-3" />;
  }
}

export function VisualKeyframesGallery({
  keyframes,
  isLoading = false,
  currentTime = 0,
  onSeek,
  className,
}: VisualKeyframesGalleryProps) {
  const { t } = useTranslation();
  const [activeFilter, setActiveFilter] = useState<KeyframeCueFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedOcrIds, setExpandedOcrIds] = useState<Record<string, boolean>>({});
  const [selectedKeyframe, setSelectedKeyframe] = useState<VideoKeyframeItem | null>(null);

  const getCueLabel = (cueType: string): string => {
    switch (cueType) {
      case 'ALL':
        return t('recording.visuals.filters.all');
      case 'SLIDE':
        return t('recording.visuals.filters.slide');
      case 'SCREEN_SHARE':
        return t('recording.visuals.filters.screenShare');
      case 'ACTIVE_SPEAKER':
        return t('recording.visuals.filters.activeSpeaker');
      case 'DEMO_ACTION':
        return t('recording.visuals.filters.demoAction');
      default:
        return cueType;
    }
  };

  const sortedKeyframes = useMemo(() => {
    if (!keyframes || keyframes.length === 0) {
      return [];
    }
    return [...keyframes].sort((a, b) => {
      if (a.timestamp_seconds !== b.timestamp_seconds) {
        return a.timestamp_seconds - b.timestamp_seconds;
      }
      return a.sequence_order - b.sequence_order;
    });
  }, [keyframes]);

  const filteredKeyframes = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    return sortedKeyframes.filter((kf) => {
      if (activeFilter !== 'ALL' && kf.cue_type !== activeFilter) {
        return false;
      }
      if (!normalizedQuery) {
        return true;
      }
      const haystack = `${kf.title} ${kf.visual_summary} ${kf.extracted_text}`.toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [sortedKeyframes, activeFilter, searchQuery]);

  const toggleOcrExpand = (id: string) => {
    setExpandedOcrIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const resetFilters = () => {
    setActiveFilter('ALL');
    setSearchQuery('');
  };

  if (isLoading) {
    return (
      <div
        data-testid="visual-keyframes-loading"
        aria-busy="true"
        aria-label={t('recording.visuals.loadingLabel')}
        className={cn('space-y-4', className)}
      >
        <div className="flex flex-wrap items-center gap-2">
          {CUE_FILTERS.map((filter) => (
            <Skeleton key={filter} className="h-8 w-24 rounded-full" />
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="rounded-xl border border-border/60 bg-card/60 overflow-hidden p-3 space-y-3"
            >
              <Skeleton className="aspect-video w-full rounded-lg" />
              <div className="flex items-center justify-between">
                <Skeleton className="h-5 w-24 rounded-full" />
                <Skeleton className="h-6 w-16 rounded-full" />
              </div>
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-12 w-full" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!sortedKeyframes || sortedKeyframes.length === 0) {
    return (
      <div
        data-testid="empty-keyframes-state"
        className={cn(
          'flex flex-col items-center justify-center p-8 rounded-xl border border-dashed border-border/80 bg-card/40 text-center',
          className
        )}
      >
        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-3">
          <Images className="h-5 w-5" />
        </div>
        <h4 className="text-sm font-semibold text-foreground">
          {t('recording.visuals.emptyTitle')}
        </h4>
        <p className="text-xs text-muted-foreground mt-1 max-w-xs">
          {t('recording.visuals.emptyDescription')}
        </p>
      </div>
    );
  }

  return (
    <div data-testid="visual-keyframes-gallery" className={cn('space-y-4', className)}>
      {/* Header & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-foreground">
            {t('recording.visuals.listTitle', { count: filteredKeyframes.length })}
          </h3>
          <p className="text-xs text-muted-foreground">
            {t('recording.visuals.listSubtitle')}
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
          <Input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('recording.visuals.searchPlaceholder')}
            aria-label={t('recording.visuals.searchPlaceholder')}
            data-testid="keyframes-search-input"
            className="h-8 pl-8 pr-8 text-xs"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label={t('recording.visuals.clearFilters')}
              data-testid="keyframes-search-clear"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Cue-Type Filter Chips */}
      <div
        role="group"
        aria-label={t('recording.visuals.sectionTitle')}
        className="flex flex-wrap items-center gap-1.5"
      >
        {CUE_FILTERS.map((filter) => {
          const isActive = activeFilter === filter;
          return (
            <Button
              key={filter}
              type="button"
              variant={isActive ? 'default' : 'outline'}
              size="sm"
              aria-pressed={isActive}
              data-testid={`cue-filter-${filter}`}
              onClick={() => setActiveFilter(filter)}
              className={cn(
                'h-7 rounded-full px-3 text-xs font-medium gap-1.5',
                !isActive && 'bg-card/60 text-muted-foreground hover:text-foreground'
              )}
            >
              {filter !== 'ALL' && getCueIcon(filter)}
              <span>{getCueLabel(filter)}</span>
            </Button>
          );
        })}
      </div>

      {/* Filtered Empty State */}
      {filteredKeyframes.length === 0 ? (
        <div
          data-testid="empty-filtered-keyframes-state"
          className="flex flex-col items-center justify-center p-8 rounded-xl border border-dashed border-border/80 bg-card/40 text-center"
        >
          <p className="text-sm font-semibold text-foreground">
            {t('recording.visuals.emptyFilteredTitle')}
          </p>
          <p className="text-xs text-muted-foreground mt-1 max-w-xs">
            {t('recording.visuals.emptyFilteredDescription')}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={resetFilters}
            data-testid="reset-keyframes-filters-btn"
            className="mt-3 h-7 text-xs"
          >
            {t('recording.visuals.clearFilters')}
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredKeyframes.map((kf) => {
            const displayTitle = kf.title || t('recording.visuals.untitled');
            const isNearCurrentTime =
              currentTime > 0 && Math.abs(currentTime - kf.timestamp_seconds) <= 5;
            const hasLongOcr = kf.extracted_text.length > OCR_PREVIEW_THRESHOLD;
            const isOcrExpanded = Boolean(expandedOcrIds[kf.id]);

            return (
              <article
                key={kf.id}
                data-testid={`keyframe-card-${kf.id}`}
                className={cn(
                  'group flex flex-col rounded-xl border overflow-hidden transition-all duration-200',
                  isNearCurrentTime
                    ? 'border-primary/60 bg-primary/5 shadow-sm ring-1 ring-primary/20'
                    : 'border-border/60 bg-card/60 hover:border-border hover:bg-card hover:shadow-xs'
                )}
              >
                {/* Thumbnail with Lightbox Trigger */}
                <div className="relative aspect-video w-full bg-muted overflow-hidden border-b border-border/40">
                  <button
                    type="button"
                    onClick={() => setSelectedKeyframe(kf)}
                    aria-label={t('recording.visuals.openPreview', { title: displayTitle })}
                    data-testid={`keyframe-preview-trigger-${kf.id}`}
                    className="relative block w-full h-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={kf.s3_image_url}
                      alt={t('recording.visuals.imageAlt', {
                        time: kf.timestamp_formatted,
                        title: displayTitle,
                      })}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                    <span className="absolute right-2 bottom-2 inline-flex items-center justify-center rounded-md bg-background/80 backdrop-blur-xs p-1.5 text-foreground opacity-80 group-hover:opacity-100 transition-opacity shadow-xs">
                      <Expand className="h-3.5 w-3.5" />
                    </span>
                  </button>

                  {/* Clickable Timestamp Pill */}
                  <button
                    type="button"
                    onClick={() => onSeek?.(kf.timestamp_seconds)}
                    aria-label={t('recording.visuals.jumpToTimestamp', {
                      time: kf.timestamp_formatted,
                    })}
                    data-testid={`keyframe-seek-btn-${kf.id}`}
                    className={cn(
                      'absolute left-2 bottom-2 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-mono font-semibold shadow-xs transition-colors cursor-pointer',
                      'bg-background/90 text-foreground hover:bg-primary hover:text-primary-foreground backdrop-blur-xs'
                    )}
                  >
                    <Clock className="h-3 w-3" />
                    <span>{kf.timestamp_formatted}</span>
                  </button>
                </div>

                {/* Card Body */}
                <div className="flex flex-col flex-1 p-3.5 gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <Badge
                      variant="outline"
                      data-testid={`keyframe-cue-badge-${kf.id}`}
                      className={cn(
                        'text-[10px] font-medium px-2 py-0.5 gap-1',
                        getCueBadgeClassName(kf.cue_type)
                      )}
                    >
                      {getCueIcon(kf.cue_type)}
                      <span>{getCueLabel(kf.cue_type)}</span>
                    </Badge>

                    <span className="text-[11px] text-muted-foreground font-mono">
                      {Math.round(kf.confidence * 100)}%
                    </span>
                  </div>

                  <h4 className="text-sm font-semibold text-foreground line-clamp-1">
                    {displayTitle}
                  </h4>

                  {kf.visual_summary && (
                    <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">
                      {kf.visual_summary}
                    </p>
                  )}

                  {kf.extracted_text && (
                    <div className="mt-auto pt-2 border-t border-border/40">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                        {t('recording.visuals.extractedTextLabel')}
                      </p>
                      <p
                        data-testid={`keyframe-ocr-text-${kf.id}`}
                        className={cn(
                          'text-xs font-mono text-foreground/90 bg-muted/50 rounded-md p-2 whitespace-pre-wrap break-words',
                          !isOcrExpanded && hasLongOcr && 'line-clamp-3'
                        )}
                      >
                        {kf.extracted_text}
                      </p>
                      {hasLongOcr && (
                        <button
                          type="button"
                          onClick={() => toggleOcrExpand(kf.id)}
                          aria-expanded={isOcrExpanded}
                          data-testid={`keyframe-toggle-ocr-${kf.id}`}
                          className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline cursor-pointer"
                        >
                          {isOcrExpanded ? (
                            <>
                              <ChevronUp className="h-3 w-3" />
                              <span>{t('recording.visuals.showLessText')}</span>
                            </>
                          ) : (
                            <>
                              <ChevronDown className="h-3 w-3" />
                              <span>{t('recording.visuals.showMoreText')}</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Accessible Lightbox / Preview Dialog */}
      <Dialog
        open={Boolean(selectedKeyframe)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedKeyframe(null);
          }
        }}
      >
        <DialogContent
          data-testid="keyframe-lightbox-dialog"
          className="sm:max-w-3xl max-h-[90vh] overflow-y-auto"
        >
          {selectedKeyframe && (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <Badge
                    variant="outline"
                    className={cn(
                      'text-[11px] font-medium px-2 py-0.5 gap-1',
                      getCueBadgeClassName(selectedKeyframe.cue_type)
                    )}
                  >
                    {getCueIcon(selectedKeyframe.cue_type)}
                    <span>{getCueLabel(selectedKeyframe.cue_type)}</span>
                  </Badge>

                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      onSeek?.(selectedKeyframe.timestamp_seconds);
                      setSelectedKeyframe(null);
                    }}
                    data-testid="lightbox-seek-btn"
                    className="h-6 px-2.5 text-xs font-mono gap-1"
                  >
                    <Clock className="h-3 w-3" />
                    <span>{selectedKeyframe.timestamp_formatted}</span>
                  </Button>

                  <span className="text-xs text-muted-foreground">
                    {t('recording.visuals.confidenceLabel', {
                      percent: Math.round(selectedKeyframe.confidence * 100),
                    })}
                  </span>
                </div>

                <DialogTitle>
                  {selectedKeyframe.title || t('recording.visuals.untitled')}
                </DialogTitle>
                <DialogDescription
                  className={cn(!selectedKeyframe.visual_summary && 'sr-only')}
                >
                  {selectedKeyframe.visual_summary ||
                    t('recording.visuals.imageAlt', {
                      time: selectedKeyframe.timestamp_formatted,
                      title: selectedKeyframe.title || t('recording.visuals.untitled'),
                    })}
                </DialogDescription>
              </DialogHeader>

              <div className="rounded-lg overflow-hidden border border-border bg-muted">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={selectedKeyframe.s3_image_url}
                  alt={t('recording.visuals.imageAlt', {
                    time: selectedKeyframe.timestamp_formatted,
                    title: selectedKeyframe.title || t('recording.visuals.untitled'),
                  })}
                  className="w-full max-h-[60vh] object-contain mx-auto"
                />
              </div>

              {selectedKeyframe.extracted_text && (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {t('recording.visuals.extractedTextLabel')}
                  </p>
                  <div className="text-xs font-mono text-foreground bg-muted/60 rounded-lg p-3 whitespace-pre-wrap break-words max-h-48 overflow-y-auto border border-border/50">
                    {selectedKeyframe.extracted_text}
                  </div>
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
