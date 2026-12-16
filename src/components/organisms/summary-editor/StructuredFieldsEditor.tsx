'use client';

import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/atoms/button';
import { Input } from '@/components/atoms/input';
import { Textarea } from '@/components/atoms/textarea';
import { Label } from '@/components/atoms/label';
import { Switch } from '@/components/atoms/switch';
import { useTranslation } from '@/locales';

function formatFieldLabel(key: string): string {
  return key
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function createEmptyObjectLike(template: Record<string, unknown>): Record<string, unknown> {
  const clone: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(template)) {
    if (typeof v === 'string') clone[k] = '';
    else if (typeof v === 'number') clone[k] = 0;
    else if (typeof v === 'boolean') clone[k] = false;
    else if (Array.isArray(v)) clone[k] = [];
    else if (isPlainObject(v)) clone[k] = createEmptyObjectLike(v);
    else clone[k] = '';
  }
  return clone;
}

interface JsonFallbackFieldProps {
  fieldKey: string;
  label: string;
  value: unknown;
  rawText: string | undefined;
  error?: string;
  disabled?: boolean;
  onChangeText: (fieldKey: string, text: string) => void;
}

function JsonFallbackField({
  fieldKey,
  label,
  value,
  rawText,
  error,
  disabled,
  onChangeText,
}: JsonFallbackFieldProps) {
  const displayValue = rawText !== undefined ? rawText : JSON.stringify(value, null, 2);

  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium">{label} (JSON)</Label>
      <Textarea
        rows={4}
        className="font-mono text-xs"
        data-testid={`json-field-${fieldKey}`}
        value={displayValue}
        onChange={(e) => onChangeText(fieldKey, e.target.value)}
        disabled={disabled}
      />
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

interface StructuredFieldsEditorProps {
  data: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
  jsonDrafts: Record<string, string>;
  jsonErrors: Record<string, string>;
  onJsonDraftChange: (path: string, text: string) => void;
  disabled?: boolean;
  pathPrefix?: string;
  depth?: number;
}

export function StructuredFieldsEditor({
  data,
  onChange,
  jsonDrafts,
  jsonErrors,
  onJsonDraftChange,
  disabled = false,
  pathPrefix = '',
  depth = 0,
}: StructuredFieldsEditorProps) {
  const { t } = useTranslation();

  const updateKey = (key: string, nextVal: unknown) => {
    onChange({ ...data, [key]: nextVal });
  };

  return (
    <div className="space-y-4" data-testid={depth === 0 ? 'structured-fields-editor' : undefined}>
      {Object.entries(data).map(([key, value]) => {
        const fieldPath = pathPrefix ? `${pathPrefix}.${key}` : key;
        const label = formatFieldLabel(key);

        if (value === null || value === undefined || typeof value === 'string') {
          const strVal = typeof value === 'string' ? value : '';
          const useTextarea = strVal.length > 90 || strVal.includes('\n');
          return (
            <div key={fieldPath} className="space-y-1.5">
              <Label htmlFor={`field-${fieldPath}`}>{label}</Label>
              {useTextarea ? (
                <Textarea
                  id={`field-${fieldPath}`}
                  data-testid={`field-input-${fieldPath}`}
                  rows={3}
                  value={strVal}
                  onChange={(e) => updateKey(key, e.target.value)}
                  disabled={disabled}
                />
              ) : (
                <Input
                  id={`field-${fieldPath}`}
                  data-testid={`field-input-${fieldPath}`}
                  value={strVal}
                  onChange={(e) => updateKey(key, e.target.value)}
                  disabled={disabled}
                />
              )}
            </div>
          );
        }

        if (typeof value === 'number') {
          return (
            <div key={fieldPath} className="space-y-1.5">
              <Label htmlFor={`field-${fieldPath}`}>{label}</Label>
              <Input
                id={`field-${fieldPath}`}
                type="number"
                data-testid={`field-input-${fieldPath}`}
                value={Number.isNaN(value) ? '' : value}
                onChange={(e) => updateKey(key, Number(e.target.value))}
                disabled={disabled}
              />
            </div>
          );
        }

        if (typeof value === 'boolean') {
          return (
            <div key={fieldPath} className="flex items-center justify-between rounded-lg border border-border/50 px-3 py-2">
              <Label htmlFor={`field-${fieldPath}`} className="cursor-pointer">
                {label}
              </Label>
              <Switch
                id={`field-${fieldPath}`}
                data-testid={`field-switch-${fieldPath}`}
                checked={value}
                onCheckedChange={(checked) => updateKey(key, checked)}
                disabled={disabled}
              />
            </div>
          );
        }

        if (Array.isArray(value)) {
          const isStringArray = value.every((item) => typeof item === 'string');
          if (isStringArray) {
            return (
              <div key={fieldPath} className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>{label}</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => updateKey(key, [...value, ''])}
                    disabled={disabled}
                    data-testid={`add-array-item-${fieldPath}`}
                    className="h-7 text-xs gap-1"
                  >
                    <Plus className="h-3 w-3" />
                    <span>{t('recording.summaryEditor.addItem')}</span>
                  </Button>
                </div>
                {value.length === 0 && (
                  <p className="text-xs text-muted-foreground italic">
                    {t('recording.summaryEditor.emptyList')}
                  </p>
                )}
                {value.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <Input
                      data-testid={`array-item-input-${fieldPath}-${idx}`}
                      value={item as string}
                      onChange={(e) => {
                        const nextArr = value.map((v, i) => (i === idx ? e.target.value : v));
                        updateKey(key, nextArr);
                      }}
                      disabled={disabled}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => updateKey(key, value.filter((_, i) => i !== idx))}
                      disabled={disabled}
                      data-testid={`remove-array-item-${fieldPath}-${idx}`}
                      className="shrink-0 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            );
          }

          const isObjectArray = value.every((item) => isPlainObject(item));
          if (isObjectArray && depth < 2) {
            return (
              <div key={fieldPath} className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <Label>{label}</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const template = isPlainObject(value[0])
                        ? createEmptyObjectLike(value[0])
                        : {};
                      updateKey(key, [...value, template]);
                    }}
                    disabled={disabled}
                    data-testid={`add-object-item-${fieldPath}`}
                    className="h-7 text-xs gap-1"
                  >
                    <Plus className="h-3 w-3" />
                    <span>{t('recording.summaryEditor.addItem')}</span>
                  </Button>
                </div>
                {value.length === 0 && (
                  <p className="text-xs text-muted-foreground italic">
                    {t('recording.summaryEditor.emptyList')}
                  </p>
                )}
                {value.map((item, idx) => (
                  <div
                    key={idx}
                    data-testid={`object-item-${fieldPath}-${idx}`}
                    className="rounded-xl border border-border/60 bg-background/60 p-3.5 space-y-3"
                  >
                    <div className="flex items-center justify-between border-b border-border/40 pb-2">
                      <span className="text-xs font-semibold text-muted-foreground">
                        {label} #{idx + 1}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => updateKey(key, value.filter((_, i) => i !== idx))}
                        disabled={disabled}
                        data-testid={`remove-object-item-${fieldPath}-${idx}`}
                        className="h-6 px-2 text-xs text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                    <StructuredFieldsEditor
                      data={item as Record<string, unknown>}
                      onChange={(nextItem) => {
                        const nextArr = value.map((v, i) => (i === idx ? nextItem : v));
                        updateKey(key, nextArr);
                      }}
                      jsonDrafts={jsonDrafts}
                      jsonErrors={jsonErrors}
                      onJsonDraftChange={onJsonDraftChange}
                      disabled={disabled}
                      pathPrefix={`${fieldPath}.${idx}`}
                      depth={depth + 1}
                    />
                  </div>
                ))}
              </div>
            );
          }

          return (
            <JsonFallbackField
              key={fieldPath}
              fieldKey={fieldPath}
              label={label}
              value={value}
              rawText={jsonDrafts[fieldPath]}
              error={jsonErrors[fieldPath]}
              disabled={disabled}
              onChangeText={onJsonDraftChange}
            />
          );
        }

        if (isPlainObject(value) && depth < 2) {
          return (
            <div
              key={fieldPath}
              className="rounded-xl border border-border/60 bg-background/50 p-4 space-y-3"
            >
              <Label className="text-sm font-semibold">{label}</Label>
              <StructuredFieldsEditor
                data={value}
                onChange={(nextObj) => updateKey(key, nextObj)}
                jsonDrafts={jsonDrafts}
                jsonErrors={jsonErrors}
                onJsonDraftChange={onJsonDraftChange}
                disabled={disabled}
                pathPrefix={fieldPath}
                depth={depth + 1}
              />
            </div>
          );
        }

        return (
          <JsonFallbackField
            key={fieldPath}
            fieldKey={fieldPath}
            label={label}
            value={value}
            rawText={jsonDrafts[fieldPath]}
            error={jsonErrors[fieldPath]}
            disabled={disabled}
            onChangeText={onJsonDraftChange}
          />
        );
      })}
    </div>
  );
}
