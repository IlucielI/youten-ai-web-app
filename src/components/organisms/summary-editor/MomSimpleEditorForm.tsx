'use client';

import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/atoms/button';
import { Input } from '@/components/atoms/input';
import { Textarea } from '@/components/atoms/textarea';
import { Label } from '@/components/atoms/label';
import { useTranslation } from '@/locales';

export interface MomSimpleNextActionValue {
  pic?: string | null;
  action: string;
  target?: string | null;
}

export interface MomSimpleTopicValue {
  topic_title: string;
  notes: string[];
  next_actions: MomSimpleNextActionValue[];
}

export interface MomSimpleFormData {
  meeting_title: string;
  meeting_date: string;
  agenda: string;
  topics: MomSimpleTopicValue[];
}

export function toMomSimpleFormData(raw: Record<string, unknown>): MomSimpleFormData {
  const rawTopics = Array.isArray(raw.topics) ? raw.topics : [];
  const topics: MomSimpleTopicValue[] = rawTopics.map((item) => {
    const topic = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
    const rawNotes = Array.isArray(topic.notes) ? topic.notes : [];
    const rawActions = Array.isArray(topic.next_actions) ? topic.next_actions : [];

    return {
      topic_title: typeof topic.topic_title === 'string' ? topic.topic_title : '',
      notes: rawNotes.map((n) => (typeof n === 'string' ? n : String(n ?? ''))),
      next_actions: rawActions.map((a) => {
        const act = (a && typeof a === 'object' ? a : {}) as Record<string, unknown>;
        return {
          pic: typeof act.pic === 'string' ? act.pic : '',
          action: typeof act.action === 'string' ? act.action : '',
          target: typeof act.target === 'string' ? act.target : '',
        };
      }),
    };
  });

  return {
    meeting_title: typeof raw.meeting_title === 'string' ? raw.meeting_title : '',
    meeting_date: typeof raw.meeting_date === 'string' ? raw.meeting_date : '',
    agenda: typeof raw.agenda === 'string' ? raw.agenda : '',
    topics,
  };
}

export function fromMomSimpleFormData(
  form: MomSimpleFormData,
  base: Record<string, unknown>
): Record<string, unknown> {
  return {
    ...base,
    meeting_title: form.meeting_title,
    meeting_date: form.meeting_date,
    agenda: form.agenda,
    topics: form.topics.map((topic) => ({
      topic_title: topic.topic_title,
      notes: topic.notes,
      next_actions: topic.next_actions.map((act) => ({
        pic: act.pic || null,
        action: act.action,
        target: act.target || null,
      })),
    })),
  };
}

interface MomSimpleEditorFormProps {
  value: MomSimpleFormData;
  onChange: (next: MomSimpleFormData) => void;
  disabled?: boolean;
}

export function MomSimpleEditorForm({
  value,
  onChange,
  disabled = false,
}: MomSimpleEditorFormProps) {
  const { t } = useTranslation();

  const updateTopic = (index: number, patch: Partial<MomSimpleTopicValue>) => {
    const nextTopics = value.topics.map((topic, idx) =>
      idx === index ? { ...topic, ...patch } : topic
    );
    onChange({ ...value, topics: nextTopics });
  };

  const addTopic = () => {
    onChange({
      ...value,
      topics: [...value.topics, { topic_title: '', notes: [''], next_actions: [] }],
    });
  };

  const removeTopic = (index: number) => {
    onChange({
      ...value,
      topics: value.topics.filter((_, idx) => idx !== index),
    });
  };

  const addNote = (topicIdx: number) => {
    const topic = value.topics[topicIdx];
    if (!topic) return;
    updateTopic(topicIdx, { notes: [...topic.notes, ''] });
  };

  const updateNote = (topicIdx: number, noteIdx: number, text: string) => {
    const topic = value.topics[topicIdx];
    if (!topic) return;
    const notes = topic.notes.map((n, idx) => (idx === noteIdx ? text : n));
    updateTopic(topicIdx, { notes });
  };

  const removeNote = (topicIdx: number, noteIdx: number) => {
    const topic = value.topics[topicIdx];
    if (!topic) return;
    updateTopic(topicIdx, { notes: topic.notes.filter((_, idx) => idx !== noteIdx) });
  };

  const addAction = (topicIdx: number) => {
    const topic = value.topics[topicIdx];
    if (!topic) return;
    updateTopic(topicIdx, {
      next_actions: [...topic.next_actions, { pic: '', action: '', target: '' }],
    });
  };

  const updateAction = (
    topicIdx: number,
    actionIdx: number,
    patch: Partial<MomSimpleNextActionValue>
  ) => {
    const topic = value.topics[topicIdx];
    if (!topic) return;
    const next_actions = topic.next_actions.map((act, idx) =>
      idx === actionIdx ? { ...act, ...patch } : act
    );
    updateTopic(topicIdx, { next_actions });
  };

  const removeAction = (topicIdx: number, actionIdx: number) => {
    const topic = value.topics[topicIdx];
    if (!topic) return;
    updateTopic(topicIdx, {
      next_actions: topic.next_actions.filter((_, idx) => idx !== actionIdx),
    });
  };

  return (
    <div className="space-y-5" data-testid="mom-simple-editor-form">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="mom-simple-meeting-title">{t('recording.summaryEditor.meetingTitle')}</Label>
          <Input
            id="mom-simple-meeting-title"
            data-testid="mom-simple-meeting-title-input"
            value={value.meeting_title}
            onChange={(e) => onChange({ ...value, meeting_title: e.target.value })}
            disabled={disabled}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="mom-simple-meeting-date">{t('recording.summaryEditor.meetingDate')}</Label>
          <Input
            id="mom-simple-meeting-date"
            data-testid="mom-simple-meeting-date-input"
            value={value.meeting_date}
            onChange={(e) => onChange({ ...value, meeting_date: e.target.value })}
            disabled={disabled}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="mom-simple-agenda">{t('recording.summaryEditor.agenda')}</Label>
        <Textarea
          id="mom-simple-agenda"
          data-testid="mom-simple-agenda-input"
          rows={2}
          value={value.agenda}
          onChange={(e) => onChange({ ...value, agenda: e.target.value })}
          disabled={disabled}
        />
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label className="text-sm font-semibold">{t('recording.summaryEditor.topics')}</Label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addTopic}
            disabled={disabled}
            data-testid="add-topic-btn"
            className="h-7 text-xs gap-1"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{t('recording.summaryEditor.addTopic')}</span>
          </Button>
        </div>

        {value.topics.length === 0 && (
          <p className="text-xs text-muted-foreground italic">{t('recording.summaryEditor.emptyList')}</p>
        )}

        {value.topics.map((topic, topicIdx) => (
          <div
            key={topicIdx}
            data-testid={`topic-editor-${topicIdx}`}
            className="rounded-xl border border-border/60 bg-background/60 p-4 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex-1 space-y-1.5">
                <Label htmlFor={`topic-title-${topicIdx}`}>
                  {topicIdx + 1}. {t('recording.summaryEditor.topicTitle')}
                </Label>
                <Input
                  id={`topic-title-${topicIdx}`}
                  data-testid={`topic-title-input-${topicIdx}`}
                  value={topic.topic_title}
                  onChange={(e) => updateTopic(topicIdx, { topic_title: e.target.value })}
                  disabled={disabled}
                />
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => removeTopic(topicIdx)}
                disabled={disabled}
                data-testid={`remove-topic-btn-${topicIdx}`}
                className="mt-6 text-destructive hover:text-destructive hover:bg-destructive/10"
                title={t('recording.summaryEditor.removeTopic')}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>

            {/* Notes */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs text-muted-foreground">{t('recording.summaryEditor.notes')}</Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => addNote(topicIdx)}
                  disabled={disabled}
                  data-testid={`add-note-btn-${topicIdx}`}
                  className="h-6 text-xs gap-1 px-2"
                >
                  <Plus className="h-3 w-3" />
                  <span>{t('recording.summaryEditor.addNote')}</span>
                </Button>
              </div>
              {topic.notes.map((note, noteIdx) => (
                <div key={noteIdx} className="flex items-center gap-2">
                  <Input
                    value={note}
                    placeholder={t('recording.summaryEditor.notePlaceholder')}
                    data-testid={`topic-${topicIdx}-note-input-${noteIdx}`}
                    onChange={(e) => updateNote(topicIdx, noteIdx, e.target.value)}
                    disabled={disabled}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeNote(topicIdx, noteIdx)}
                    disabled={disabled}
                    data-testid={`topic-${topicIdx}-remove-note-${noteIdx}`}
                    className="shrink-0 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>

            {/* Next Actions */}
            <div className="space-y-2 pt-2 border-t border-border/40">
              <div className="flex items-center justify-between">
                <Label className="text-xs text-muted-foreground">
                  {t('recording.summaryEditor.nextActions')}
                </Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => addAction(topicIdx)}
                  disabled={disabled}
                  data-testid={`add-action-btn-${topicIdx}`}
                  className="h-6 text-xs gap-1 px-2"
                >
                  <Plus className="h-3 w-3" />
                  <span>{t('recording.summaryEditor.addAction')}</span>
                </Button>
              </div>
              {topic.next_actions.map((act, actionIdx) => (
                <div
                  key={actionIdx}
                  className="grid grid-cols-1 gap-2 rounded-lg border border-border/40 bg-card/50 p-2.5 sm:grid-cols-[1fr_2fr_1fr_auto] sm:items-center"
                >
                  <Input
                    value={act.pic || ''}
                    placeholder={t('recording.summaryEditor.pic')}
                    data-testid={`topic-${topicIdx}-action-pic-${actionIdx}`}
                    onChange={(e) => updateAction(topicIdx, actionIdx, { pic: e.target.value })}
                    disabled={disabled}
                  />
                  <Input
                    value={act.action}
                    placeholder={t('recording.summaryEditor.action')}
                    data-testid={`topic-${topicIdx}-action-text-${actionIdx}`}
                    onChange={(e) => updateAction(topicIdx, actionIdx, { action: e.target.value })}
                    disabled={disabled}
                  />
                  <Input
                    value={act.target || ''}
                    placeholder={t('recording.summaryEditor.target')}
                    data-testid={`topic-${topicIdx}-action-target-${actionIdx}`}
                    onChange={(e) => updateAction(topicIdx, actionIdx, { target: e.target.value })}
                    disabled={disabled}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeAction(topicIdx, actionIdx)}
                    disabled={disabled}
                    data-testid={`topic-${topicIdx}-remove-action-${actionIdx}`}
                    className="text-muted-foreground hover:text-destructive justify-self-end"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
