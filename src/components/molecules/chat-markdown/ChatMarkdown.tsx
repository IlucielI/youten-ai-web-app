'use client';

import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { CitationBadge } from '@/components/atoms/citation-badge';
import { parseTimestamp } from '@/lib/time';
import { cn } from '@/lib/utils';

export interface ChatMarkdownProps {
  content: string;
  onSeek?: (timestamp: number) => void;
  enableTimestampBadges?: boolean;
  className?: string;
}

/**
 * Transforms timestamp patterns like [01:06] or [01:06 - 01:24] into special markdown links
 * while preserving code fences and inline code.
 */
export function linkifyTimestamps(content: string): string {
  if (!content) return '';

  const codeBlocks: string[] = [];
  const placeholder = (idx: number) => `___CODE_BLOCK_${idx}___`;

  let preserved = content.replace(/(```[\s\S]*?```|`[^`\n]+`)/g, (match) => {
    codeBlocks.push(match);
    return placeholder(codeBlocks.length - 1);
  });

  const timestampRegex = /\[(\d{1,2}:\d{2}(?::\d{2})?)(?:\s*-\s*(\d{1,2}:\d{2}(?::\d{2})?))?\](?!\()/g;

  preserved = preserved.replace(timestampRegex, (fullMatch, startTimeStr, endTimeStr) => {
    const label = fullMatch.slice(1, -1).trim();
    const endQuery = endTimeStr ? `&end=${encodeURIComponent(endTimeStr)}` : '';
    return `[${label}](timestamp:${startTimeStr}?label=${encodeURIComponent(fullMatch)}${endQuery})`;
  });

  return preserved.replace(/___CODE_BLOCK_(\d+)___/g, (_, idx) => codeBlocks[Number(idx)] || '');
}

/**
 * Sanitizes URLs in markdown while preserving custom timestamp: protocols.
 */
export function safeUrlTransform(url: string): string {
  if (url.startsWith('timestamp:')) return url;
  if (/^(https?|mailto|tel):/i.test(url) || (url.startsWith('/') && !url.startsWith('//')) || url.startsWith('#')) {
    return url;
  }
  return '';
}

/**
 * Shared Markdown renderer for AI chat responses across ChatPanel and WorkspaceChatDrawer.
 */
export function ChatMarkdown({
  content,
  onSeek,
  enableTimestampBadges = false,
  className,
}: ChatMarkdownProps) {
  if (!content) return null;

  const processed = enableTimestampBadges ? linkifyTimestamps(content) : content;

  return (
    <div
      className={cn(
        'prose prose-xs dark:prose-invert max-w-none text-foreground leading-relaxed font-sans break-words space-y-1.5 [&>p]:mb-1.5 [&>p:last-child]:mb-0',
        className
      )}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        urlTransform={safeUrlTransform}
        components={{
          h1: ({ children }) => (
            <h1 className="text-sm font-bold text-foreground mt-2.5 mb-1 first:mt-0">{children}</h1>
          ),
          h2: ({ children }) => (
            <h2 className="text-[13px] font-semibold text-foreground mt-2 mb-1 first:mt-0">{children}</h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-xs font-semibold text-foreground mt-1.5 mb-0.5 first:mt-0">{children}</h3>
          ),
          h4: ({ children }) => (
            <h4 className="text-xs font-medium text-foreground mt-1.5 mb-0.5 first:mt-0">{children}</h4>
          ),
          a: ({ href, children }) => {
            if (href?.startsWith('timestamp:')) {
              const url = href.replace('timestamp:', '');
              const [timePart, queryPart] = url.split('?');
              const startSeconds = timePart.includes(':')
                ? parseTimestamp(timePart)
                : Number(timePart) || 0;

              let label: string | undefined;
              if (queryPart) {
                const params = new URLSearchParams(queryPart);
                label = params.get('label') || undefined;
              }
              const displayLabel =
                label || (typeof children === 'string' ? `[${children}]` : undefined);

              return (
                <CitationBadge
                  timestamp={startSeconds}
                  label={displayLabel}
                  onClick={onSeek}
                  className="mx-0.5 inline-flex align-middle"
                />
              );
            }
            if (!href) {
              return <span>{children}</span>;
            }
            return (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline hover:text-primary/80"
              >
                {children}
              </a>
            );
          },
          p: ({ children }) => (
            <p className="leading-relaxed mb-1.5 last:mb-0">{children}</p>
          ),
          strong: ({ children }) => (
            <strong className="font-semibold text-foreground">{children}</strong>
          ),
          em: ({ children }) => (
            <em className="italic text-foreground/90">{children}</em>
          ),
          ul: ({ children }) => (
            <ul className="list-disc list-outside pl-4 space-y-1 my-1 marker:text-primary/70">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal list-outside pl-4 space-y-1 my-1 marker:text-primary/70">{children}</ol>
          ),
          li: ({ children }) => (
            <li className="leading-relaxed">{children}</li>
          ),
          code: ({ children, className: codeClassName }) => {
            const isInline = !codeClassName?.includes('language-');
            if (isInline) {
              return (
                <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-foreground border border-border/40">
                  {children}
                </code>
              );
            }
            return <code className={codeClassName}>{children}</code>;
          },
          pre: ({ children }) => (
            <pre className="rounded-lg bg-muted/80 p-2 my-1.5 overflow-x-auto text-[11px] font-mono border border-border/50">
              {children}
            </pre>
          ),
          blockquote: ({ children }) => (
            <blockquote className="border-l-2 border-primary/60 pl-2.5 italic my-1 text-muted-foreground">
              {children}
            </blockquote>
          ),
          hr: () => <hr className="my-2 border-border/60" />,
          table: ({ children }) => (
            <div className="my-2 overflow-x-auto rounded-md border border-border/60">
              <table className="w-full border-collapse text-[11px]">{children}</table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-muted/70 text-foreground">{children}</thead>
          ),
          th: ({ children }) => (
            <th className="border-b border-border/60 px-2 py-1 text-left font-semibold">{children}</th>
          ),
          td: ({ children }) => (
            <td className="border-t border-border/40 px-2 py-1 align-top">{children}</td>
          ),
        }}
      >
        {processed}
      </ReactMarkdown>
    </div>
  );
}

