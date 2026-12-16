'use client';

import React, { useState, useMemo } from 'react';
import { Loader2, Save, X } from 'lucide-react';
import { TemplateKey } from '@/server/constants/template.constant';
import { Button } from '@/components/atoms/button';
import { Textarea } from '@/components/atoms/textarea';
import { Label } from '@/components/atoms/label';
import { repairAndParseJsonObject } from '@/lib/json-repair';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/locales';
import type { SummaryData } from '@/components/organisms/summary-viewer';
import {
  MomSimpleEditorForm,
  toMomSimpleFormData,
  fromMomSimpleFormData,
  type MomSimpleFormData,
} from './MomSimpleEditorForm';
import { StructuredFieldsEditor } from './StructuredFieldsEditor';

export interface SummaryEditorProps {
  summary: SummaryData;
  onSave: (payload: {
    structured_data: Record<string, unknown>;
    markdown_content?: string;
  }) => Promise<void> | void;
  onCancel: () => void;
  isSaving?: boolean;
  className?: string;
}

function setByPath(
  root: Record<string, unknown>,
  path: string,
  value: unknown
): Record<string, unknown> {
  const parts = path.split('.');
  const clone = structuredClone(root);
  let cursor: unknown = clone;

  for (let i = 0; i < parts.length - 1; i++) {
    const part = parts[i];
    if (Array.isArray(cursor)) {
      cursor = cursor[Number(part)];
    } else if (cursor && typeof cursor === 'object') {
      cursor = (cursor as Record<string, unknown>)[part];
    } else {
      return clone;
    }
  }

  const last = parts[parts.length - 1];
  if (Array.isArray(cursor)) {
    cursor[Number(last)] = value;
  } else if (cursor && typeof cursor === 'object') {
    (cursor as Record<string, unknown>)[last] = value;
  }

  return clone;
}

export function SummaryEditor({
  summary,
  onSave,
  onCancel,
  isSaving = false,
  className,
}: SummaryEditorProps) {
  const { t } = useTranslation();

  const normalizedCategory = (summary.template_category || '').trim().toUpperCase();
  const isMomSimple = normalizedCategory === TemplateKey.MOM_SIMPLE;

  const initialStructuredData = useMemo(() => {
    if (summary.structured_data && Object.keys(summary.structured_data).length > 0) {
      return structuredClone(summary.structured_data);
    }
    if (summary.markdown_content) {
      const parsed = repairAndParseJsonObject(summary.markdown_content);
      if (parsed) return parsed;
    }
    return {};
  }, [summary.structured_data, summary.markdown_content]);

  const [momSimpleForm, setMomSimpleForm] = useState<MomSimpleFormData>(() =>
    toMomSimpleFormData(initialStructuredData)
  );
  const [genericData, setGenericData] = useState<Record<string, unknown>>(initialStructuredData);
  const [markdownDraft, setMarkdownDraft] = useState<string>(summary.markdown_content || '');
  const [jsonDrafts, setJsonDrafts] = useState<Record<string, string>>({});
  const [jsonErrors, setJsonErrors] = useState<Record<string, string>>({});

  const handleJsonDraftChange = (path: string, text: string) => {
    setJsonDrafts((prev) => ({ ...prev, [path]: text }));
    setJsonErrors((prev) => {
      if (!prev[path]) return prev;
      const next = { ...prev };
      delete next[path];
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isMomSimple) {
      const nextStructured = fromMomSimpleFormData(momSimpleForm, initialStructuredData);
      await onSave({
        structured_data: nextStructured,
        ...(summary.markdown_content !== undefined
          ? { markdown_content: summary.markdown_content }
          : {}),
      });
      return;
    }

    if (Object.keys(genericData).length === 0) {
      await onSave({
        structured_data: {},
        markdown_content: markdownDraft,
      });
      return;
    }

    let mergedData = genericData;
    const nextErrors: Record<string, string> = {};

    for (const [path, rawText] of Object.entries(jsonDrafts)) {
      try {
        const parsed = JSON.parse(rawText);
        mergedData = setByPath(mergedData, path, parsed);
      } catch {
        nextErrors[path] = t('recording.summaryEditor.invalidJson', { field: path });
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setJsonErrors(nextErrors);
      return;
    }

    await onSave({
      structured_data: mergedData,
      ...(summary.markdown_content !== undefined
        ? { markdown_content: summary.markdown_content }
        : {}),
    });
  };

  const hasStructuredFields = isMomSimple || Object.keys(genericData).length > 0;

  return (
    <form
      onSubmit={handleSubmit}
      data-testid="summary-editor"
      className={cn(
        'rounded-2xl border border-border/70 bg-card/60 p-5 sm:p-6 space-y-6 shadow-sm',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border/50 pb-4">
        <div>
          <h3 className="text-base font-bold text-foreground">
            {t('recording.summaryEditor.title')}
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            {summary.template_category}
            {summary.version ? ` • v${summary.version}` : ''}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onCancel}
            disabled={isSaving}
            data-testid="summary-editor-cancel-btn"
            className="gap-1.5"
          >
            <X className="h-3.5 w-3.5" />
            <span>{t('recording.summaryEditor.cancel')}</span>
          </Button>
          <Button
            type="submit"
            size="sm"
            disabled={isSaving}
            data-testid="summary-editor-save-btn"
            className="gap-1.5"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>{t('recording.summaryEditor.saving')}</span>
              </>
            ) : (
              <>
                <Save className="h-3.5 w-3.5" />
                <span>{t('recording.summaryEditor.save')}</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Body */}
      {isMomSimple ? (
        <MomSimpleEditorForm
          value={momSimpleForm}
          onChange={setMomSimpleForm}
          disabled={isSaving}
        />
      ) : hasStructuredFields ? (
        <StructuredFieldsEditor
          data={genericData}
          onChange={setGenericData}
          jsonDrafts={jsonDrafts}
          jsonErrors={jsonErrors}
          onJsonDraftChange={handleJsonDraftChange}
          disabled={isSaving}
        />
      ) : (
        <div className="space-y-1.5">
          <Label htmlFor="summary-markdown-editor">Markdown</Label>
          <Textarea
            id="summary-markdown-editor"
            data-testid="summary-markdown-input"
            rows={12}
            value={markdownDraft}
            onChange={(e) => setMarkdownDraft(e.target.value)}
            disabled={isSaving}
          />
        </div>
      )}
    </form>
  );
}
