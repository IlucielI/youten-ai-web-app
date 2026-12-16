import React from 'react';
import type {
  MomSimpleNextAction,
  MomSimpleStructuredData,
  MomSimpleTopic,
} from '@/server/schemas/summary.schema';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/atoms/card';
import { Badge } from '@/components/atoms/badge';
import { Calendar, CheckSquare, ClipboardList, FileText, ListChecks } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface MomSimpleRendererProps {
  data: MomSimpleStructuredData;
  className?: string;
}

function hasText(value?: string | null): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function TopicNotesSection({ notes }: { notes: string[] }) {
  const validNotes = notes.filter((note) => hasText(note));
  if (validNotes.length === 0) {
    return null;
  }

  return (
    <div className="space-y-1.5">
      <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1.5">
        <FileText className="h-3.5 w-3.5 text-sky-400 shrink-0" />
        <span>Catatan</span>
      </h4>
      <ul className="list-disc list-inside space-y-1 text-sm text-foreground/90">
        {validNotes.map((note, idx) => (
          <li key={idx} className="leading-relaxed break-words">
            {note.trim()}
          </li>
        ))}
      </ul>
    </div>
  );
}

function TopicNextActionsSection({ actions }: { actions: MomSimpleNextAction[] }) {
  const validActions = actions.filter((item) => hasText(item.action));
  if (validActions.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2">
      <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1.5">
        <CheckSquare className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
        <span>Next Actions</span>
      </h4>
      <ul className="space-y-2">
        {validActions.map((item, idx) => {
          const pic = hasText(item.pic) ? item.pic.trim() : null;
          const target = hasText(item.target) ? item.target.trim() : null;

          return (
            <li
              key={idx}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-border/50 bg-secondary/20 px-3 py-2 text-sm min-w-0"
            >
              <div className="break-words min-w-0">
                {pic ? (
                  <>
                    <span className="font-semibold text-foreground">{pic}</span>
                    <span className="text-muted-foreground"> – </span>
                  </>
                ) : null}
                <span className="text-foreground/90">{item.action.trim()}</span>
              </div>
              {target && (
                <Badge
                  variant="outline"
                  className="text-[11px] shrink-0 border-primary/30 bg-primary/10 text-primary whitespace-normal break-words h-auto self-start sm:self-center"
                >
                  Target: {target}
                </Badge>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function MomSimpleTopicCard({ topic, index }: { topic: MomSimpleTopic; index: number }) {
  const title = hasText(topic.topic_title) ? topic.topic_title.trim() : `Topik ${index + 1}`;
  const notes = topic.notes ?? [];
  const nextActions = topic.next_actions ?? [];

  return (
    <Card className="border-border/60 bg-card/50 max-w-full overflow-hidden">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold text-foreground break-words">
          {index + 1}. {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <TopicNotesSection notes={notes} />
        <TopicNextActionsSection actions={nextActions} />
      </CardContent>
    </Card>
  );
}

export function MomSimpleRenderer({ data, className }: MomSimpleRendererProps) {
  if (!data) {
    return null;
  }

  const topics = data.topics ?? [];
  const hasMeetingDate = hasText(data.meeting_date);
  const hasAgenda = hasText(data.agenda);
  const meetingTitle = hasText(data.meeting_title)
    ? data.meeting_title.trim()
    : 'Minutes of Meeting (Ringkas)';

  return (
    <div
      data-testid="mom-simple-summary-renderer"
      className={cn('space-y-6 text-foreground max-w-full min-w-0', className)}
    >
      {/* Header: Title, Tanggal, Agenda */}
      <div className="rounded-xl border border-border/60 bg-card/60 p-5 backdrop-blur-sm shadow-sm max-w-full min-w-0 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
          <ListChecks className="h-4 w-4 shrink-0" />
          <span>Minutes of Meeting (Ringkas)</span>
        </div>

        <h2 className="text-xl font-bold text-foreground md:text-2xl break-words min-w-0">
          {meetingTitle}
        </h2>

        {(hasMeetingDate || hasAgenda) && (
          <div className="space-y-1.5 pt-1 text-sm text-muted-foreground">
            {hasMeetingDate && (
              <div className="flex items-start gap-2 break-words min-w-0">
                <Calendar className="h-4 w-4 text-sky-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-medium text-foreground">Tanggal:</span>{' '}
                  <span>{data.meeting_date!.trim()}</span>
                </div>
              </div>
            )}
            {hasAgenda && (
              <div className="flex items-start gap-2 break-words min-w-0">
                <ClipboardList className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <div>
                  <span className="font-medium text-foreground">Agenda:</span>{' '}
                  <span>{data.agenda!.trim()}</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Numbered Topics */}
      {topics.length > 0 && (
        <div className="space-y-4 max-w-full min-w-0">
          {topics.map((topic, idx) => (
            <MomSimpleTopicCard key={idx} topic={topic} index={idx} />
          ))}
        </div>
      )}
    </div>
  );
}
