'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useChatStore } from '@/stores/chat.store';
import { usePlayerStore } from '@/stores/player.store';
import { ChatChips } from '@/components/molecules/chat-chips';
import {
  ChatMarkdown,
  linkifyTimestamps,
  safeUrlTransform,
} from '@/components/molecules/chat-markdown';
import { CitationBadge } from '@/components/atoms/citation-badge';
import { Button } from '@/components/atoms/button';
import { Textarea } from '@/components/atoms/textarea';
import {
  Sparkles,
  Bot,
  User,
  Send,
  Trash2,
  X,
  Loader2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/locales';

export interface ChatPanelProps {
  recordingId?: string;
  template?: string | null;
  isOpen?: boolean;
  onClose?: () => void;
  onSendMessage?: (message: string) => Promise<void> | void;
  onSeekAudio?: (timestamp: number) => void;
  className?: string;
}

export { linkifyTimestamps, safeUrlTransform };

/**
 * Parses markdown message content (including bold, italics, lists, code) and renders
 * inline timestamp citations like [01:06] or [01:06 - 01:24] as interactive CitationBadge components.
 */
export function renderMessageContent(content: string, onSeek?: (timestamp: number) => void) {
  if (!content) return null;
  return <ChatMarkdown content={content} onSeek={onSeek} enableTimestampBadges />;
}

export function ChatPanel({
  template,
  isOpen = true,
  onClose,
  onSendMessage,
  onSeekAudio,
  className,
}: ChatPanelProps) {
  const { t } = useTranslation();
  const [inputValue, setInputValue] = useState('');
  const messageContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Zustand Chat Store
  const {
    messages,
    isStreaming,
    streamingContent,
    streamingCitations,
    error,
    addUserMessage,
    clearChat,
  } = useChatStore();

  const seek = onSeekAudio || ((sec: number) => usePlayerStore.getState().seek(sec));

  // Find the most recent user prompt in messages for retry
  const lastUserPrompt =
    messages.slice().reverse().find((m) => m?.role === 'user' && m?.content?.trim())?.content?.trim() || '';

  // Auto-scroll ONLY the internal message container, never scrolling the main page window or left column
  useEffect(() => {
    const container = messageContainerRef.current;
    if (!container) return;

    // If streaming, only auto-scroll if user is already near the bottom (prevents jumping when reading history)
    if (isStreaming) {
      const isNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 120;
      if (!isNearBottom) return;
    }

    if (typeof container.scrollTo === 'function') {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: isStreaming ? 'auto' : 'smooth',
      });
    } else {
      container.scrollTop = container.scrollHeight;
    }
  }, [messages, streamingContent, isStreaming]);

  if (!isOpen) return null;

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || inputValue).trim();
    if (!text || isStreaming) return;

    setInputValue('');
    addUserMessage(text);

    if (onSendMessage) {
      await onSendMessage(text);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  return (
    <aside
      data-testid="chat-panel"
      className={cn(
        'flex flex-col h-full w-full max-w-md rounded-2xl border border-border/80 bg-card/80 backdrop-blur-xl shadow-2xl transition-all overflow-hidden',
        className
      )}
      aria-label="AI Chat Panel"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border/60 p-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 text-primary border border-primary/30">
            <Bot className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
              <span>{t('recording.chat.title')}</span>
              <Sparkles className="h-3 w-3 text-amber-400" />
            </h3>
            <p className="text-[11px] text-muted-foreground">RAG Contextual AI</p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {messages.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={clearChat}
              disabled={isStreaming}
              title={t('recording.chat.clearTitle')}
              className="text-muted-foreground hover:text-rose-400"
              data-testid="clear-chat-btn"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          )}

          {onClose && (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={onClose}
              title={t('recording.chat.closeTitle')}
              className="text-muted-foreground hover:text-foreground"
              data-testid="close-chat-btn"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Message Stream */}
      <div
        ref={messageContainerRef}
        className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin"
        data-testid="chat-message-list"
      >
        {messages.length === 0 && !isStreaming ? (
          <div
            data-testid="chat-empty-state"
            className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground space-y-3"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary/80 border border-border/60">
              <Sparkles className="h-6 w-6 text-primary" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-semibold text-foreground">
                {t('recording.chat.emptyTitle')}
              </h4>
              <p className="text-xs text-muted-foreground max-w-xs leading-relaxed">
                {t('recording.chat.emptyDescription')}
              </p>
            </div>

            <div className="w-full pt-4 border-t border-border/40">
              <ChatChips
                template={template}
                onSelectPrompt={(prompt) => void handleSend(prompt)}
              />
            </div>
          </div>
        ) : (
          <>
            {messages
              .filter((msg) => !msg.isStreaming && (msg.role === 'user' ? Boolean(msg.content?.trim()) : true))
              .map((msg) => {
              const isUser = msg.role === 'user';
              const isEmptyAssistant = !isUser && !msg.content?.trim();
              return (
                <div
                  key={msg.id}
                  className={cn('flex gap-2.5 text-xs', isUser ? 'justify-end' : 'justify-start')}
                  data-testid={`chat-message-${msg.id}`}
                >
                  {!isUser && (
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/20 text-primary mt-0.5">
                      <Bot className="h-3.5 w-3.5" />
                    </div>
                  )}

                  <div
                    className={cn(
                      'max-w-[85%] rounded-2xl px-3.5 py-2.5 leading-relaxed space-y-1.5 shadow-sm',
                      isUser
                        ? 'bg-primary text-primary-foreground rounded-tr-sm'
                        : isEmptyAssistant
                          ? 'bg-destructive/10 text-destructive border border-destructive/30 rounded-tl-sm'
                          : 'bg-secondary/70 text-foreground border border-border/50 rounded-tl-sm'
                    )}
                  >
                    {isUser ? (
                      <div className="whitespace-pre-wrap break-words">{msg.content}</div>
                    ) : isEmptyAssistant ? (
                      <div className="space-y-2" data-testid="chat-empty-response-error">
                        <div className="flex items-center gap-1.5 font-medium">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{t('recording.chat.emptyResponseError')}</span>
                        </div>
                        {onSendMessage && lastUserPrompt && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => void handleSend(lastUserPrompt)}
                            className="h-7 px-2.5 text-[11px] gap-1 border-destructive/30 hover:bg-destructive/10 cursor-pointer"
                            data-testid="retry-chat-btn"
                          >
                            <RefreshCw className="w-3 h-3" />
                            {t('recording.chat.retryButton')}
                          </Button>
                        )}
                      </div>
                    ) : (
                      renderMessageContent(msg.content, seek)
                    )}

                    {/* Attached Citations if any */}
                    {!isUser && !isEmptyAssistant && msg.citations && msg.citations.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1.5 border-t border-border/30">
                        <span className="text-[10px] text-muted-foreground mr-1">
                          {t('recording.chat.sourceLabel')}
                        </span>
                        {msg.citations.map((cite, cIdx) => (
                          <CitationBadge
                            key={cIdx}
                            timestamp={cite.start_time}
                            snippet={cite.snippet}
                            recordingTitle={cite.recording_title}
                            onClick={seek}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  {isUser && (
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground mt-0.5">
                      <User className="h-3.5 w-3.5" />
                    </div>
                  )}
                </div>
              );
            })}

            {/* Active Streaming Response Turn */}
            {isStreaming && (
              <div
                className="flex gap-2.5 text-xs justify-start"
                data-testid="chat-streaming-indicator"
              >
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/20 text-primary mt-0.5">
                  <Bot className="h-3.5 w-3.5" />
                </div>
                <div className="max-w-[85%] min-w-[140px] rounded-2xl rounded-tl-sm bg-secondary/70 text-foreground border border-border/50 px-3.5 py-2.5 leading-relaxed space-y-1.5 shadow-sm">
                  {streamingContent.trim() ? (
                    <div className="relative">
                      {renderMessageContent(streamingContent, seek)}
                      <span className="inline-block animate-pulse text-primary font-bold ml-0.5" aria-hidden="true">▍</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 py-0.5" data-testid="chat-thinking-indicator">
                      <div className="flex items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-primary animate-bounce [animation-delay:-0.3s]" />
                        <span className="h-1.5 w-1.5 rounded-full bg-primary animate-bounce [animation-delay:-0.15s]" />
                        <span className="h-1.5 w-1.5 rounded-full bg-primary animate-bounce" />
                      </div>
                      <span className="text-[11px] text-muted-foreground font-medium animate-pulse select-none">
                        {t('recording.chat.thinking')}
                      </span>
                    </div>
                  )}

                  {streamingCitations.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1.5 border-t border-border/30">
                      <span className="text-[10px] text-muted-foreground mr-1">
                        {t('recording.chat.sourceLabel')}
                      </span>
                      {streamingCitations.map((cite, cIdx) => (
                        <CitationBadge
                          key={cIdx}
                          timestamp={cite.start_time}
                          snippet={cite.snippet}
                          recordingTitle={cite.recording_title}
                          onClick={seek}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Error Banner */}
      {error && (
        <div
          data-testid="chat-error-banner"
          className="mx-4 mb-2 rounded-lg border border-destructive/30 bg-destructive/10 p-2.5 flex items-center gap-2 text-xs text-destructive"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span className="flex-1 break-words">{error}</span>
          {onSendMessage && lastUserPrompt && !isStreaming && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleSend(lastUserPrompt)}
              className="h-6 px-2 text-[11px] gap-1 shrink-0 border-destructive/30 hover:bg-destructive/15 cursor-pointer"
              data-testid="error-retry-chat-btn"
            >
              <RefreshCw className="w-3 h-3" />
              {t('recording.chat.retryButton')}
            </Button>
          )}
        </div>
      )}

      {/* Input Box Footer */}
      <div className="border-t border-border/60 p-3 bg-card/40">
        <div className="flex items-end gap-2 rounded-xl border border-border/80 bg-background/60 p-1.5 focus-within:border-primary/60 focus-within:ring-1 focus-within:ring-primary/40 transition-all">
          <Textarea
            ref={textareaRef}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isStreaming}
            placeholder={t('recording.chat.inputPlaceholder')}
            rows={1}
            className="min-h-[38px] max-h-24 resize-none border-0 bg-transparent text-xs p-2 shadow-none focus-visible:ring-0 placeholder:text-muted-foreground/70"
            data-testid="chat-input-textarea"
          />

          <Button
            type="button"
            size="icon-sm"
            onClick={() => void handleSend()}
            disabled={!inputValue.trim() || isStreaming}
            className="shrink-0 h-8 w-8 rounded-lg"
            data-testid="send-chat-btn"
            title={t('recording.chat.sendTitle')}
          >
            {isStreaming ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
          </Button>
        </div>
      </div>
    </aside>
  );
}
