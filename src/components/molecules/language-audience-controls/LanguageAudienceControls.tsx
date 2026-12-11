'use client';

import React, { useMemo, useState } from 'react';
import {
  LanguageOption,
  TargetAudiencePreset,
} from '@/server/constants/recording.constant';
import { Label } from '@/components/atoms/label';
import { Input } from '@/components/atoms/input';
import { SearchableSelect, SearchableSelectOption } from '@/components/molecules/searchable-select';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/locales';

export interface LanguageAudienceControlsProps {
  sourceLanguage?: string;
  onSourceLanguageChange?: (value: string) => void;
  outputLanguage: string;
  onOutputLanguageChange: (value: string) => void;
  targetAudience: string;
  onTargetAudienceChange: (value: string) => void;
  showSourceLanguage?: boolean;
  disabled?: boolean;
  idPrefix?: string;
  className?: string;
}

const PRESET_AUDIENCE_VALUES: readonly string[] = [
  TargetAudiencePreset.AUTO,
  TargetAudiencePreset.DEV_TO_PM,
  TargetAudiencePreset.PM_TO_EXECUTIVE,
  TargetAudiencePreset.TECHNICAL_TO_BUSINESS,
];

export function LanguageAudienceControls({
  sourceLanguage = LanguageOption.AUTO,
  onSourceLanguageChange,
  outputLanguage,
  onOutputLanguageChange,
  targetAudience,
  onTargetAudienceChange,
  showSourceLanguage = true,
  disabled = false,
  idPrefix = 'controls',
  className,
}: LanguageAudienceControlsProps) {
  const { t } = useTranslation();

  const isPresetValue = PRESET_AUDIENCE_VALUES.includes(targetAudience);
  const [isCustomMode, setIsCustomMode] = useState<boolean>(
    () => targetAudience !== '' && !isPresetValue
  );

  const sourceLanguageOptions: SearchableSelectOption[] = useMemo(
    () => [
      { value: LanguageOption.AUTO, label: t('ingestion.upload.languageAutoDetect') },
      { value: LanguageOption.ID, label: t('ingestion.upload.languageId') },
      { value: LanguageOption.EN, label: t('ingestion.upload.languageEn') },
    ],
    [t]
  );

  const outputLanguageOptions: SearchableSelectOption[] = useMemo(
    () => [
      { value: LanguageOption.AUTO, label: t('ingestion.upload.languageFollowAudio') },
      { value: LanguageOption.ID, label: t('ingestion.upload.languageId') },
      { value: LanguageOption.EN, label: t('ingestion.upload.languageEn') },
    ],
    [t]
  );

  const audienceOptions: SearchableSelectOption[] = useMemo(
    () => [
      { value: TargetAudiencePreset.AUTO, label: t('ingestion.upload.audienceAuto') },
      { value: TargetAudiencePreset.DEV_TO_PM, label: t('ingestion.upload.audienceDevToPm') },
      { value: TargetAudiencePreset.PM_TO_EXECUTIVE, label: t('ingestion.upload.audiencePmToExec') },
      { value: TargetAudiencePreset.TECHNICAL_TO_BUSINESS, label: t('ingestion.upload.audienceTechToBiz') },
      { value: TargetAudiencePreset.CUSTOM, label: t('ingestion.upload.audienceCustom') },
    ],
    [t]
  );

  const selectedAudienceDropdownValue = isCustomMode
    ? TargetAudiencePreset.CUSTOM
    : isPresetValue
      ? targetAudience
      : TargetAudiencePreset.CUSTOM;

  const handleAudienceSelectChange = (val: string) => {
    if (val === TargetAudiencePreset.CUSTOM) {
      setIsCustomMode(true);
      if (isPresetValue) {
        onTargetAudienceChange('');
      }
      return;
    }
    setIsCustomMode(false);
    onTargetAudienceChange(val);
  };

  const targetAudienceControl = (
    <div className="space-y-1.5">
      <Label
        htmlFor={`${idPrefix}-target-audience`}
        className="text-xs font-semibold text-foreground"
      >
        {t('ingestion.upload.targetAudienceLabel')}
      </Label>
      <SearchableSelect
        id={`${idPrefix}-target-audience`}
        data-testid={`${idPrefix}-target-audience-select`}
        value={selectedAudienceDropdownValue}
        onValueChange={handleAudienceSelectChange}
        options={audienceOptions}
        disabled={disabled}
        placeholder={t('ingestion.upload.targetAudienceLabel')}
      />
    </div>
  );

  return (
    <div className={cn('space-y-3', className)}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {showSourceLanguage && onSourceLanguageChange && (
          <div className="space-y-1.5">
            <Label
              htmlFor={`${idPrefix}-source-language`}
              className="text-xs font-semibold text-foreground"
            >
              {t('ingestion.upload.sourceLanguageLabel')}
            </Label>
            <SearchableSelect
              id={`${idPrefix}-source-language`}
              data-testid={`${idPrefix}-source-language-select`}
              value={sourceLanguage}
              onValueChange={onSourceLanguageChange}
              options={sourceLanguageOptions}
              disabled={disabled}
              placeholder={t('ingestion.upload.sourceLanguageLabel')}
            />
          </div>
        )}

        <div className="space-y-1.5">
          <Label
            htmlFor={`${idPrefix}-output-language`}
            className="text-xs font-semibold text-foreground"
          >
            {t('ingestion.upload.outputLanguageLabel')}
          </Label>
          <SearchableSelect
            id={`${idPrefix}-output-language`}
            data-testid={`${idPrefix}-output-language-select`}
            value={outputLanguage}
            onValueChange={onOutputLanguageChange}
            options={outputLanguageOptions}
            disabled={disabled}
            placeholder={t('ingestion.upload.outputLanguageLabel')}
          />
        </div>

        {!showSourceLanguage && targetAudienceControl}
      </div>

      {showSourceLanguage && targetAudienceControl}

      {isCustomMode && (
        <div className="space-y-1.5">
          <Input
            id={`${idPrefix}-target-audience-custom`}
            data-testid={`${idPrefix}-target-audience-custom-input`}
            value={targetAudience}
            onChange={(e) => onTargetAudienceChange(e.target.value)}
            disabled={disabled}
            maxLength={200}
            placeholder={t('ingestion.upload.targetAudienceCustomPlaceholder')}
            className="text-xs"
          />
        </div>
      )}
    </div>
  );
}
