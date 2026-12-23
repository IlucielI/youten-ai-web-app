'use client';

import React, { useMemo } from 'react';
import {
  FileText,
  Sparkles,
  Database,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { RecordingStatus, PipelineErrorCode } from '@/server/constants';
import { PipelineErrorCard } from '@/components/molecules/pipeline-error-card';
import { Button } from '@/components/atoms/button';
import { useTranslation } from '@/locales';

export interface DocumentPipelineStepperProps {
  status: RecordingStatus | string;
  errorCode?: string | null;
  errorMessage?: string | null;
  onRetry?: () => Promise<void> | void;
  isRetrying?: boolean;
  className?: string;
}

interface DocumentStepDefinition {
  id: 'extracting' | 'summarizing' | 'indexing' | 'completed';
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  progress: number;
  matchedStatuses: readonly string[];
}

function resolveDocumentStepIndex(status: string, errorCode?: string | null): number {
  if (status === RecordingStatus.COMPLETED) return 3;
  if (status === RecordingStatus.FAILED) {
    if (errorCode === PipelineErrorCode.ERR_SUMMARIZATION_FAILED) return 1;
    if (errorCode === PipelineErrorCode.ERR_INDEXING_FAILED) return 2;
    return 0;
  }
  if (status === RecordingStatus.INDEXING) return 2;
  if (status === RecordingStatus.SUMMARIZING) return 1;
  return 0;
}

export const DocumentPipelineStepper: React.FC<DocumentPipelineStepperProps> = ({
  status,
  errorCode,
  errorMessage,
  onRetry,
  isRetrying = false,
  className,
}) => {
  const { t } = useTranslation();

  const steps = useMemo<readonly DocumentStepDefinition[]>(
    () => [
      {
        id: 'extracting',
        title: t('documents.detail.pipelineSteps.extracting.title'),
        description: t('documents.detail.pipelineSteps.extracting.description'),
        icon: FileText,
        progress: 25,
        matchedStatuses: [
          RecordingStatus.PENDING,
          RecordingStatus.QUEUED,
          RecordingStatus.VALIDATING,
          RecordingStatus.EXTRACTING,
        ],
      },
      {
        id: 'summarizing',
        title: t('documents.detail.pipelineSteps.summarizing.title'),
        description: t('documents.detail.pipelineSteps.summarizing.description'),
        icon: Sparkles,
        progress: 60,
        matchedStatuses: [RecordingStatus.SUMMARIZING],
      },
      {
        id: 'indexing',
        title: t('documents.detail.pipelineSteps.indexing.title'),
        description: t('documents.detail.pipelineSteps.indexing.description'),
        icon: Database,
        progress: 85,
        matchedStatuses: [RecordingStatus.INDEXING],
      },
      {
        id: 'completed',
        title: t('documents.detail.pipelineSteps.completed.title'),
        description: t('documents.detail.pipelineSteps.completed.description'),
        icon: CheckCircle2,
        progress: 100,
        matchedStatuses: [RecordingStatus.COMPLETED],
      },
    ],
    [t]
  );

  const isFailed = status === RecordingStatus.FAILED;
  const isCompleted = status === RecordingStatus.COMPLETED;
  const currentStepIndex = resolveDocumentStepIndex(status, errorCode);
  const progressPercent = isCompleted
    ? 100
    : steps[currentStepIndex]?.progress ?? 25;

  return (
    <div
      data-testid="document-pipeline-stepper"
      className={cn(
        'w-full rounded-2xl border border-border/80 bg-card/95 backdrop-blur-md shadow-sm p-5 sm:p-6 md:p-8 space-y-6',
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] sm:text-xs font-semibold text-primary uppercase tracking-wider">
            {t('documents.detail.badge')}
          </span>
          <h3
            data-testid="document-pipeline-headline"
            className="text-lg sm:text-xl font-bold tracking-tight text-foreground mt-1"
          >
            {isFailed
              ? t('documents.detail.failedTitle')
              : t('documents.detail.processingTitle')}
          </h3>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            {t('documents.detail.processingDescription')}
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          {isFailed && onRetry && (
            <Button
              type="button"
              size="sm"
              variant="destructive"
              onClick={onRetry}
              disabled={isRetrying}
              data-testid="document-pipeline-retry-btn"
              className="gap-1.5 text-xs font-semibold"
            >
              <RefreshCw className={cn('w-3.5 h-3.5', isRetrying && 'animate-spin')} />
              <span>
                {isRetrying
                  ? t('pipeline.stepper.retryingButton')
                  : t('pipeline.stepper.retryButton')}
              </span>
            </Button>
          )}

          <div
            data-testid="document-pipeline-progress-badge"
            className={cn(
              'px-3 py-1 rounded-full text-xs font-bold font-mono h-8 flex items-center justify-center',
              isCompleted
                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                : isFailed
                  ? 'bg-destructive/15 text-destructive border border-destructive/30'
                  : 'bg-primary/15 text-primary border border-primary/30'
            )}
          >
            {progressPercent}%
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="relative h-2 w-full overflow-hidden rounded-full bg-muted/80">
        <div
          data-testid="document-pipeline-progress-fill"
          style={{ width: `${progressPercent}%` }}
          className={cn(
            'h-full transition-all duration-500 ease-out rounded-full',
            isCompleted
              ? 'bg-emerald-500'
              : isFailed
                ? 'bg-destructive'
                : 'bg-gradient-to-r from-primary to-indigo-500'
          )}
        />
      </div>

      {/* 4-Stage Document Pipeline Grid (No Audio Transcription Step) */}
      <div
        data-testid="document-stepper-grid"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
      >
        {steps.map((step, idx) => {
          const StepIcon = step.icon;
          const isCurrent = idx === currentStepIndex && !isCompleted && !isFailed;
          const isPassed = idx < currentStepIndex || isCompleted;
          const isErrorStep = idx === currentStepIndex && isFailed;

          return (
            <div
              key={step.id}
              data-testid={`document-pipeline-step-${step.id}`}
              className={cn(
                'relative flex flex-col p-4 rounded-xl border transition-all duration-300 min-h-[132px]',
                isPassed && 'bg-emerald-500/5 border-emerald-500/20 text-foreground',
                isCurrent && 'bg-primary/5 border-primary/40 shadow-sm ring-2 ring-primary/20',
                isErrorStep && 'bg-destructive/10 border-destructive/40 shadow-sm ring-2 ring-destructive/20',
                !isPassed && !isCurrent && !isErrorStep && 'bg-card/50 border-border/50 text-muted-foreground opacity-60'
              )}
            >
              <div className="flex items-center justify-between mb-3">
                <div
                  className={cn(
                    'p-2 rounded-lg transition-colors',
                    isPassed && 'bg-emerald-500/15 text-emerald-500',
                    isCurrent && 'bg-primary text-primary-foreground shadow-sm',
                    isErrorStep && 'bg-destructive text-destructive-foreground shadow-sm',
                    !isPassed && !isCurrent && !isErrorStep && 'bg-muted text-muted-foreground'
                  )}
                >
                  {isPassed ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : isCurrent ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : isErrorStep ? (
                    <AlertCircle className="w-4 h-4" />
                  ) : (
                    <StepIcon className="w-4 h-4" />
                  )}
                </div>

                <span className="text-xs font-mono font-medium text-muted-foreground">
                  0{idx + 1}
                </span>
              </div>

              <h5 className="text-xs sm:text-sm font-semibold text-foreground leading-snug">
                {step.title}
              </h5>
              <p className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed mt-1 flex-1">
                {step.description}
              </p>
            </div>
          );
        })}
      </div>

      {isFailed && (
        <div className="pt-2">
          <PipelineErrorCard
            errorCode={errorCode}
            errorMessage={errorMessage}
            onRetry={onRetry}
            isRetrying={isRetrying}
          />
        </div>
      )}
    </div>
  );
};
