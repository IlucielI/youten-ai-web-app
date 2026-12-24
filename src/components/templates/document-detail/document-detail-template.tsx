'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Download,
  FileText,
  HardDrive,
  Loader2,
  RefreshCw,
  Share2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Navbar } from '@/components/organisms/navbar';
import { Footer } from '@/components/organisms/footer';
import { Badge } from '@/components/atoms/badge';
import { Button } from '@/components/atoms/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/atoms/tabs';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/atoms/alert-dialog';
import { SummaryViewer } from '@/components/organisms/summary-viewer';
import { SummaryEditor } from '@/components/organisms/summary-editor';
import { SummaryVersionTabs } from '@/components/molecules/summary-version-tabs';
import { RegenerateModal } from '@/components/organisms/regenerate-modal';
import { ExportMenu } from '@/components/molecules/export-menu';
import { ChatPanel } from '@/components/organisms/chat-panel';
import { ShareDialog } from '@/components/molecules/share-dialog';
import { GuestWarningBanner } from '@/components/molecules/guest-warning-banner';
import { DocumentTextViewer } from '@/components/organisms/document-text-viewer';
import { DocumentPipelineStepper } from '@/components/organisms/document-pipeline-stepper';
import { formatFileSize } from '@/components/organisms/upload-dropzone';
import { RecordingStatus } from '@/server/constants';
import { TemplateKey } from '@/server/constants/template.constant';
import { useTranslation } from '@/locales';
import { cn } from '@/lib/utils';
import { useChatStore } from '@/stores/chat.store';
import { useDocumentDetail, type DocumentDetailTabKey } from '@/hooks/use-document-detail';
import { useRecordingChatStream } from '@/hooks/use-recording-chat-stream';

export interface DocumentDetailTemplateProps {
  documentId: string;
}

export const DocumentDetailTemplate: React.FC<DocumentDetailTemplateProps> = ({
  documentId,
}) => {
  const { t, locale } = useTranslation();

  const {
    document,
    isLoading,
    errorMessage,
    activeTab,
    setActiveTab,
    summaryVersions,
    selectedVersionId,
    activeSummaryData,
    isActivatingVersion,
    isRegenerateOpen,
    setIsRegenerateOpen,
    isRegenerating,
    isUpdatingSummary,
    handleSelectVersion,
    handleActivateVersion,
    handleRegenerate,
    updateSummaryVersion,
    isShareOpen,
    setIsShareOpen,
    isShared,
    shareToken,
    handleToggleShare,
    isExportOpen,
    setIsExportOpen,
    handleExport,
    isDownloading,
    handleDownload,
    isDeleteOpen,
    setIsDeleteOpen,
    isDeleting,
    handleDelete,
    isRetrying,
    handleRetry,
    isLoggedIn,
    isClaiming,
    handleManualClaim,
    canExportPdf,
  } = useDocumentDetail(documentId);

  const { isChatOpen, setIsChatOpen, toggleChat, sendMessage } = useRecordingChatStream({
    recordingId: documentId,
    recordingTitle: document?.title,
    chatEndpoint: `/api/documents/${documentId}/chat`,
  });

  const addUserMessage = useChatStore((state) => state.addUserMessage);
  const [isEditingSummary, setIsEditingSummary] = useState(false);

  useEffect(() => {
    setIsEditingSummary(false);
  }, [selectedVersionId]);

  if (isLoading) {
    return (
      <div
        data-testid="document-detail-loading"
        className="min-h-screen flex flex-col bg-background text-foreground"
      >
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">{t('common.actions.loading')}</p>
        </div>
      </div>
    );
  }

  if (errorMessage || !document) {
    return (
      <div
        data-testid="document-detail-error"
        className="min-h-screen flex flex-col bg-background text-foreground"
      >
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto">
          <div className="w-12 h-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center mb-4">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-foreground">{t('documents.detail.notFound')}</h2>
          <p className="text-sm text-muted-foreground mt-2">
            {errorMessage || t('documents.detail.notFound')}
          </p>
          <Button asChild className="mt-6">
            <Link href={isLoggedIn ? '/dashboard' : '/'}>
              {t('documents.detail.backToDashboard')}
            </Link>
          </Button>
        </div>
        <Footer />
      </div>
    );
  }

  const isCompleted = document.status === RecordingStatus.COMPLETED;
  const backHref = isLoggedIn ? '/dashboard' : '/';

  return (
    <div
      data-testid="document-detail-container"
      className="min-h-screen flex flex-col bg-background text-foreground selection:bg-primary/20 selection:text-primary"
    >
      <Navbar />

      {/* Document Header Toolbar */}
      <header
        data-testid="document-header-toolbar"
        className="border-b border-border/80 bg-background/80 backdrop-blur-md sticky top-16 z-30"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Left: Breadcrumbs, Title, Metadata */}
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Link
                href={backHref}
                data-testid="back-to-dashboard-link"
                className="inline-flex items-center gap-1 hover:text-foreground transition-colors font-medium"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{t('documents.detail.backToDashboard')}</span>
              </Link>
              <span>•</span>
              <span
                data-testid="document-filename"
                className="font-mono text-[11px] truncate max-w-[220px]"
                title={document.original_filename}
              >
                {document.original_filename}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <h1
                data-testid="document-title"
                className="text-lg sm:text-xl md:text-2xl font-bold text-foreground tracking-tight truncate max-w-xl"
              >
                {document.title}
              </h1>

              <Badge
                variant="secondary"
                data-testid="document-type-badge"
                className="text-xs font-medium flex items-center gap-1"
              >
                <FileText className="w-3 h-3" />
                <span>{t('documents.detail.badge')}</span>
              </Badge>

              {document.mime_type && (
                <Badge
                  variant="outline"
                  data-testid="document-mime-type"
                  className="text-xs font-mono"
                >
                  {document.mime_type}
                </Badge>
              )}

              <Badge
                variant="secondary"
                data-testid="document-file-size"
                className="text-xs font-mono flex items-center gap-1"
              >
                <HardDrive className="w-3 h-3 text-muted-foreground" />
                <span>{formatFileSize(document.file_size_bytes)}</span>
              </Badge>

              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Calendar className="w-3.5 h-3.5" />
                <span>
                  {new Date(document.created_at).toLocaleDateString(
                    locale === 'en' ? 'en-US' : 'id-ID',
                    {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    }
                  )}
                </span>
              </div>
            </div>
          </div>

          {/* Right Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto shrink-0">
            <Button
              variant="outline"
              size="sm"
              data-testid="download-document-btn"
              onClick={handleDownload}
              disabled={isDownloading}
              className="gap-1.5 text-xs font-medium"
            >
              {isDownloading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>
                {isDownloading ? t('documents.detail.downloading') : t('documents.detail.download')}
              </span>
            </Button>

            {isCompleted && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  data-testid="header-regenerate-btn"
                  onClick={() => setIsRegenerateOpen(true)}
                  className="gap-1.5 text-xs font-medium"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{t('documents.detail.regenerate')}</span>
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  data-testid="open-share-dialog-btn"
                  onClick={() => setIsShareOpen(true)}
                  className="gap-1.5 text-xs font-medium"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>{t('recording.header.share')}</span>
                </Button>

                <ExportMenu
                  recordingId={document.id}
                  currentVersion={activeSummaryData?.version}
                  onExport={handleExport}
                  open={isExportOpen}
                  onOpenChange={setIsExportOpen}
                  isPro={isLoggedIn ? canExportPdf : false}
                />

                <Button
                  variant={isChatOpen ? 'default' : 'secondary'}
                  size="sm"
                  data-testid="toggle-chat-panel-btn"
                  onClick={toggleChat}
                  className="gap-1.5 text-xs font-medium"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{t('documents.detail.chatTab')}</span>
                </Button>
              </>
            )}

            <Button
              variant="ghost"
              size="sm"
              data-testid="delete-document-btn"
              onClick={() => setIsDeleteOpen(true)}
              className="gap-1.5 text-xs font-medium text-destructive hover:text-destructive hover:bg-destructive/10"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{t('documents.detail.delete')}</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Guest Session Warning Banner */}
      {document.is_guest && (
        <GuestWarningBanner
          recordingId={document.id}
          isLoggedIn={isLoggedIn}
          isClaiming={isClaiming}
          onClaim={handleManualClaim}
        />
      )}

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full flex-1">
        {!isCompleted ? (
          <DocumentPipelineStepper
            status={document.status}
            errorCode={document.error_code}
            errorMessage={document.error_message}
            onRetry={handleRetry}
            isRetrying={isRetrying}
          />
        ) : (
          <div className="flex flex-col lg:flex-row gap-6 items-start">
            {/* Left Main Review Canvas */}
            <div
              className={cn(
                'flex-1 w-full min-w-0 space-y-6',
                isChatOpen && 'lg:max-w-[calc(100%-400px)]'
              )}
            >
              <Tabs
                value={activeTab}
                onValueChange={(val) => setActiveTab(val as DocumentDetailTabKey)}
                className="w-full"
              >
                <TabsList
                  data-testid="document-tabs-list"
                  className="bg-muted/70 p-1 rounded-xl h-auto gap-1 mb-6 flex items-center justify-start w-fit"
                >
                  <TabsTrigger
                    value="summary"
                    data-testid="tab-trigger-summary"
                    onClick={() => setActiveTab('summary')}
                    className="flex items-center gap-2 text-xs font-semibold px-3.5 py-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{t('documents.detail.summaryTab')}</span>
                  </TabsTrigger>

                  <TabsTrigger
                    value="extracted_text"
                    data-testid="tab-trigger-extracted-text"
                    onClick={() => setActiveTab('extracted_text')}
                    className="flex items-center gap-2 text-xs font-semibold px-3.5 py-1.5"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>
                      {t('documents.detail.extractedTextTab')}
                      {document.segments?.length ? ` (${document.segments.length})` : ''}
                    </span>
                  </TabsTrigger>
                </TabsList>

                {/* Tab 1: AI Summary */}
                <TabsContent
                  value="summary"
                  data-testid="document-summary-tab-content"
                  className="space-y-6 mt-0"
                >
                  {summaryVersions.length > 0 && (
                    <SummaryVersionTabs
                      versions={summaryVersions}
                      selectedVersionId={selectedVersionId}
                      onSelectVersion={handleSelectVersion}
                      onActivateVersion={handleActivateVersion}
                      isActivating={isActivatingVersion}
                      onOpenRegenerate={() => setIsRegenerateOpen(true)}
                      onEditSummary={
                        activeSummaryData?.id ? () => setIsEditingSummary(true) : undefined
                      }
                      isEditingSummary={isEditingSummary}
                    />
                  )}

                  <div data-testid="summary-viewer-wrapper">
                    {isEditingSummary && activeSummaryData ? (
                      <SummaryEditor
                        key={activeSummaryData.id || 'active-summary'}
                        summary={activeSummaryData}
                        isSaving={isUpdatingSummary}
                        onCancel={() => setIsEditingSummary(false)}
                        onSave={async (payload) => {
                          if (!activeSummaryData.id) return;
                          await updateSummaryVersion(activeSummaryData.id, payload);
                          setIsEditingSummary(false);
                        }}
                      />
                    ) : (
                      <SummaryViewer summary={activeSummaryData} />
                    )}
                  </div>
                </TabsContent>

                {/* Tab 2: Extracted Document Text */}
                <TabsContent
                  value="extracted_text"
                  data-testid="document-extracted-text-tab-content"
                  className="mt-0"
                >
                  <DocumentTextViewer
                    segments={document.segments}
                    onAskAI={(text) => {
                      setIsChatOpen(true);
                      const prompt = t('documents.detail.askAiSectionPrompt', { text });
                      addUserMessage(prompt);
                      void sendMessage(prompt);
                    }}
                  />
                </TabsContent>
              </Tabs>
            </div>

            {/* Right Collapsible AI Chat Panel */}
            {isChatOpen && (
              <div
                data-testid="document-chat-panel"
                className="w-full lg:w-[380px] shrink-0 sticky top-[168px] max-h-[calc(100vh-184px)] flex flex-col animate-in slide-in-from-right duration-300 z-20"
              >
                <ChatPanel
                  recordingId={document.id}
                  template={activeSummaryData?.template_category || document.selected_template}
                  isOpen={isChatOpen}
                  onClose={() => setIsChatOpen(false)}
                  onSendMessage={sendMessage}
                  className="h-full max-w-none shadow-lg"
                />
              </div>
            )}
          </div>
        )}
      </main>

      <Footer />

      {/* Regenerate Summary Modal */}
      <RegenerateModal
        open={isRegenerateOpen}
        onOpenChange={setIsRegenerateOpen}
        onSubmit={async (values) => {
          await handleRegenerate({
            templateCategory: values.template_category,
            customAngle: values.custom_angle,
            outputLanguage: values.output_language,
            targetAudience: values.target_audience,
          });
        }}
        defaultTemplate={document.selected_template as TemplateKey}
        currentVersionsCount={summaryVersions.length}
        isLoading={isRegenerating}
      />

      {/* Share Dialog */}
      <ShareDialog
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        isShared={isShared}
        shareToken={shareToken}
        onToggleShare={handleToggleShare}
        isGuest={Boolean(document.is_guest)}
        onClaim={isLoggedIn ? handleManualClaim : undefined}
        claimUrl={!isLoggedIn ? `/login?claim=${document.id}` : undefined}
        isClaiming={isClaiming}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <AlertDialogContent data-testid="delete-document-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>{t('documents.detail.deleteConfirmTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('documents.detail.deleteConfirmDescription')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>
              {t('common.actions.cancel')}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                void handleDelete();
              }}
              disabled={isDeleting}
              data-testid="confirm-delete-document-btn"
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting
                ? t('documents.detail.deleting')
                : t('documents.detail.deleteConfirmButton')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
