'use client';

import React, { useMemo, useState } from 'react';
import { FileText, Search, Sparkles, X } from 'lucide-react';
import { Input } from '@/components/atoms/input';
import { Button } from '@/components/atoms/button';
import { Badge } from '@/components/atoms/badge';
import { useTranslation } from '@/locales';
import { cn } from '@/lib/utils';
import type { TranscriptSegmentDTO } from '@/server/dtos/recording.dto';

export interface DocumentTextViewerProps {
  segments?: TranscriptSegmentDTO[] | null;
  onAskAI?: (text: string) => void;
  className?: string;
}

function getSectionLabel(
  segment: TranscriptSegmentDTO,
  index: number,
  fallbackFormatter: (num: number) => string
): string {
  const label = segment.speaker_name?.trim() || segment.speaker_label?.trim() || '';
  if (!label) return fallbackFormatter(index + 1);
  const lower = label.toLowerCase();
  if (lower.startsWith('speaker') || lower.startsWith('pembicara')) {
    return fallbackFormatter(index + 1);
  }
  return label;
}

export const DocumentTextViewer: React.FC<DocumentTextViewerProps> = ({
  segments,
  onAskAI,
  className,
}) => {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');

  const orderedSegments = useMemo(() => {
    if (!Array.isArray(segments) || segments.length === 0) return [];
    return [...segments].sort((a, b) => a.sequence_order - b.sequence_order);
  }, [segments]);

  const filteredSegments = useMemo(() => {
    const trimmed = searchQuery.trim().toLowerCase();
    if (!trimmed) return orderedSegments;
    return orderedSegments.filter(
      (seg) =>
        seg.text.toLowerCase().includes(trimmed) ||
        (seg.speaker_label || '').toLowerCase().includes(trimmed) ||
        (seg.speaker_name || '').toLowerCase().includes(trimmed)
    );
  }, [orderedSegments, searchQuery]);

  if (orderedSegments.length === 0) {
    return (
      <div
        data-testid="document-text-empty"
        className={cn(
          'flex flex-col items-center justify-center py-14 px-6 text-center rounded-2xl border border-dashed border-border/80 bg-card/40',
          className
        )}
      >
        <div className="w-11 h-11 rounded-xl bg-muted flex items-center justify-center mb-3 text-muted-foreground">
          <FileText className="w-5 h-5" />
        </div>
        <p className="text-sm text-muted-foreground">{t('documents.detail.noExtractedText')}</p>
      </div>
    );
  }

  return (
    <div data-testid="document-text-viewer" className={cn('space-y-4', className)}>
      {/* Search & Section Count Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('documents.detail.searchExtractedPlaceholder')}
            data-testid="document-text-search"
            className="pl-9 pr-8 text-xs sm:text-sm"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              data-testid="document-text-search-clear"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <Badge variant="secondary" className="text-xs font-medium self-start sm:self-auto">
          {t('documents.detail.sectionsCount', { count: String(filteredSegments.length) })}
        </Badge>
      </div>

      {/* Section Cards */}
      {filteredSegments.length === 0 ? (
        <div
          data-testid="document-text-no-results"
          className="text-center py-12 border border-dashed rounded-xl bg-card/40 text-muted-foreground text-xs sm:text-sm"
        >
          {t('documents.detail.noSearchResults')}
        </div>
      ) : (
        <div data-testid="document-sections-list" className="space-y-3.5">
          {filteredSegments.map((segment, index) => {
            const sectionLabel = getSectionLabel(segment, index, (num) =>
              t('documents.detail.sectionLabel', { number: String(num) })
            );

            return (
              <article
                key={segment.id}
                data-testid={`document-section-card-${segment.id}`}
                className="group rounded-xl border border-border/70 bg-card p-4 sm:p-5 shadow-xs hover:border-border transition-colors space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="outline" className="text-[11px] font-medium text-muted-foreground">
                    {sectionLabel}
                  </Badge>

                  {onAskAI && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => onAskAI(segment.text)}
                      data-testid={`document-section-ask-ai-${segment.id}`}
                      className="h-7 px-2.5 text-xs text-muted-foreground hover:text-primary gap-1.5 opacity-80 group-hover:opacity-100 transition-opacity"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{t('documents.detail.askAiSection')}</span>
                    </Button>
                  )}
                </div>

                <p className="text-sm leading-relaxed text-foreground whitespace-pre-wrap break-words">
                  {segment.text}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
