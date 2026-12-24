'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, FileText, ExternalLink, RefreshCw } from 'lucide-react';
import { Navbar } from '@/components/organisms/navbar';
import { Footer } from '@/components/organisms/footer';
import { DocumentPipelineStepper } from '@/components/organisms/document-pipeline-stepper';
import { formatFileSize } from '@/components/organisms/upload-dropzone';
import { Button } from '@/components/atoms/button';
import { Badge } from '@/components/atoms/badge';
import { RecordingStatus } from '@/server/constants';
import { useDocumentProcessing } from '@/hooks/use-document-processing';
import { cn } from '@/lib/utils';

export interface DocumentProcessingTemplateProps {
  documentId: string;
}

export const DocumentProcessingTemplate: React.FC<DocumentProcessingTemplateProps> = ({
  documentId,
}) => {
  const {
    document,
    documentTitle,
    status,
    errorCode,
    errorMessage,
    isRetrying,
    handleRetry,
    router,
    t,
  } = useDocumentProcessing({ documentId });

  return (
    <div
      data-testid="document-processing-page"
      className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-foreground"
    >
      <Navbar />

      <main className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6 md:p-10 lg:p-12 relative overflow-hidden">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[850px] sm:w-[1100px] h-[550px] bg-gradient-to-tr from-emerald-500/10 via-primary/10 to-teal-500/10 blur-3xl pointer-events-none -z-10 rounded-full" />

        <div className="w-full max-w-4xl xl:max-w-5xl space-y-5 sm:space-y-6">
          {/* Header Action & Breadcrumb */}
          <div className="flex items-center justify-between gap-4 px-1">
            <Link
              href="/dashboard"
              data-testid="back-to-dashboard-link"
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-muted-foreground hover:text-foreground transition-colors group"
            >
              <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
              <span>{t('documents.processing.backToDashboard')}</span>
            </Link>

            <Badge
              variant="outline"
              data-testid="document-id-badge"
              className="font-mono text-xs px-2.5 py-0.5 border-border/80 bg-background/80 backdrop-blur-sm text-muted-foreground truncate max-w-[160px] sm:max-w-none"
            >
              ID: {documentId}
            </Badge>
          </div>

          {/* Document Metadata Header Card */}
          <div className="bg-card/85 backdrop-blur-sm border border-border/80 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
            <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/20">
                <FileText className="w-5 h-5" />
              </div>
              <div className="min-w-0 space-y-1">
                <h1
                  data-testid="document-title-display"
                  className="text-base sm:text-lg font-bold text-foreground truncate"
                >
                  {documentTitle}
                </h1>
                <div
                  data-testid="document-metadata-row"
                  className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground"
                >
                  {document?.original_filename && (
                    <span>
                      {t('documents.processing.sourceFileLabel')}:{' '}
                      <strong className="font-medium text-foreground">
                        {document.original_filename}
                      </strong>
                    </span>
                  )}
                  {typeof document?.file_size_bytes === 'number' && document.file_size_bytes > 0 && (
                    <span>
                      {t('documents.processing.fileSizeLabel')}:{' '}
                      <strong className="font-medium text-foreground">
                        {formatFileSize(document.file_size_bytes)}
                      </strong>
                    </span>
                  )}
                  {document?.mime_type && (
                    <span>
                      {t('documents.processing.mimeTypeLabel')}:{' '}
                      <strong className="font-medium text-foreground">
                        {document.mime_type}
                      </strong>
                    </span>
                  )}
                  {!document && <span>{t('documents.processing.subtitle')}</span>}
                </div>
              </div>
            </div>

            {status === RecordingStatus.COMPLETED && (
              <Button
                size="default"
                variant="default"
                onClick={() => router.push(`/documents/${documentId}`)}
                data-testid="view-document-result-btn"
                className="gap-2 shrink-0 px-5 py-2.5 font-semibold"
              >
                <span>{t('documents.processing.viewResult')}</span>
                <ExternalLink className="w-4 h-4" />
              </Button>
            )}

            {status === RecordingStatus.FAILED && (
              <Button
                size="default"
                variant="destructive"
                onClick={handleRetry}
                disabled={isRetrying}
                data-testid="document-header-retry-btn"
                className="gap-2 shrink-0 cursor-pointer font-semibold shadow-sm px-5 py-2.5"
              >
                <RefreshCw className={cn('w-4 h-4', isRetrying && 'animate-spin')} />
                <span>
                  {isRetrying
                    ? t('common.actions.processing')
                    : t('documents.processing.retryProcess')}
                </span>
              </Button>
            )}
          </div>

          {/* 4-Stage Document Pipeline Stepper */}
          <DocumentPipelineStepper
            status={status}
            errorCode={errorCode}
            errorMessage={errorMessage}
            onRetry={handleRetry}
            isRetrying={isRetrying}
          />
        </div>
      </main>

      <Footer />
    </div>
  );
};
