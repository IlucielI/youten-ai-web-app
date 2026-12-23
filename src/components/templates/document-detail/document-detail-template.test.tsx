import React, { useState } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { DocumentDetailTemplate } from './document-detail-template';
import { useDocumentDetail, type DocumentDetailTabKey } from '@/hooks/use-document-detail';
import { RecordingStatus } from '@/server/constants';
import { ItemType } from '@/server/constants/recording.constant';

vi.mock('@/hooks/use-document-detail', () => ({
  useDocumentDetail: vi.fn(),
}));

const mockSendMessage = vi.fn();
const mockToggleChat = vi.fn();
const mockSetIsChatOpen = vi.fn();

vi.mock('@/hooks/use-recording-chat-stream', () => ({
  useRecordingChatStream: () => ({
    isChatOpen: false,
    setIsChatOpen: mockSetIsChatOpen,
    toggleChat: mockToggleChat,
    sendMessage: mockSendMessage,
  }),
}));

vi.mock('@/components/organisms/navbar', () => ({ Navbar: () => <div data-testid="mock-navbar" /> }));
vi.mock('@/components/organisms/footer', () => ({ Footer: () => <div data-testid="mock-footer" /> }));
vi.mock('@/components/organisms/summary-viewer', () => ({
  SummaryViewer: () => <div data-testid="mock-summary-viewer" />,
}));
vi.mock('@/components/organisms/summary-editor', () => ({
  SummaryEditor: () => <div data-testid="mock-summary-editor" />,
}));
vi.mock('@/components/molecules/summary-version-tabs', () => ({
  SummaryVersionTabs: () => <div data-testid="mock-summary-version-tabs" />,
}));
vi.mock('@/components/organisms/regenerate-modal', () => ({
  RegenerateModal: () => null,
}));
vi.mock('@/components/molecules/share-dialog', () => ({
  ShareDialog: () => null,
}));
vi.mock('@/components/molecules/guest-warning-banner', () => ({
  GuestWarningBanner: () => null,
}));
vi.mock('@/components/molecules/export-menu', () => ({
  ExportMenu: () => <div data-testid="mock-export-menu" />,
}));
vi.mock('@/components/organisms/chat-panel', () => ({
  ChatPanel: () => <div data-testid="mock-chat-panel" />,
}));

function buildMockHookReturn(overrides: Partial<ReturnType<typeof useDocumentDetail>> = {}) {
  return {
    document: {
      id: 'doc-123',
      title: 'Q4 Architecture Spec',
      original_filename: 'q4-arch-spec.pdf',
      file_size_bytes: 2 * 1024 * 1024,
      duration_seconds: 0,
      source_type: 'UPLOAD',
      status: RecordingStatus.COMPLETED,
      selected_template: 'GENERAL',
      item_type: ItemType.DOCUMENT,
      mime_type: 'application/pdf',
      output_language: 'en',
      is_guest: false,
      consent_given: true,
      consent_version: '1.0',
      segments: [
        {
          id: 'seg-1',
          speaker_label: 'Page 1',
          speaker_name: 'Page 1',
          start_time: 0,
          end_time: 0,
          text: 'Introduction to microservices and event-driven architecture.',
          sequence_order: 1,
        },
        {
          id: 'seg-2',
          speaker_label: 'Page 2',
          speaker_name: 'Page 2',
          start_time: 0,
          end_time: 0,
          text: 'Database partitioning and RabbitMQ message contracts.',
          sequence_order: 2,
        },
      ],
      active_summary: {
        id: 'sum-1',
        template_category: 'GENERAL',
        version: 1,
        is_active: true,
        markdown_content: '## Summary\nMicroservices overview.',
        structured_data: { executive_summary: 'Microservices overview.' },
        created_at: '2026-10-01T10:00:00Z',
        updated_at: '2026-10-01T10:00:00Z',
      },
      chapters: [],
      highlights: [],
      created_at: '2026-10-01T10:00:00Z',
      updated_at: '2026-10-01T10:00:00Z',
    },
    isLoading: false,
    errorMessage: null,
    activeTab: 'summary' as DocumentDetailTabKey,
    setActiveTab: vi.fn(),
    allSummaries: [],
    summaryVersions: [],
    selectedVersionId: 'sum-1',
    activeSummaryData: {
      id: 'sum-1',
      version: 1,
      template_category: 'GENERAL',
      markdown_content: '## Summary',
      structured_data: {},
      is_active: true,
      created_at: '2026-10-01T10:00:00Z',
    },
    isActivatingVersion: false,
    isRegenerateOpen: false,
    setIsRegenerateOpen: vi.fn(),
    isRegenerating: false,
    isUpdatingSummary: false,
    handleSelectVersion: vi.fn(),
    handleActivateVersion: vi.fn(),
    handleRegenerate: vi.fn(),
    updateSummaryVersion: vi.fn(),
    isShareOpen: false,
    setIsShareOpen: vi.fn(),
    isShared: false,
    shareToken: null,
    handleToggleShare: vi.fn(),
    isExportOpen: false,
    setIsExportOpen: vi.fn(),
    handleExport: vi.fn(),
    isDownloading: false,
    handleDownload: vi.fn(),
    isDeleteOpen: false,
    setIsDeleteOpen: vi.fn(),
    isDeleting: false,
    handleDelete: vi.fn(),
    isRetrying: false,
    handleRetry: vi.fn(),
    isLoggedIn: true,
    isClaiming: false,
    handleManualClaim: vi.fn(),
    canExportPdf: true,
    ...overrides,
  } as unknown as ReturnType<typeof useDocumentDetail>;
}

describe('DocumentDetailTemplate', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders loading state when isLoading is true', () => {
    vi.mocked(useDocumentDetail).mockReturnValue(
      buildMockHookReturn({ isLoading: true, document: null })
    );

    render(<DocumentDetailTemplate documentId="doc-123" />);
    expect(screen.getByTestId('document-detail-loading')).toBeInTheDocument();
  });

  it('renders error state when document is not found', () => {
    vi.mocked(useDocumentDetail).mockReturnValue(
      buildMockHookReturn({ document: null, errorMessage: 'Document not found.' })
    );

    render(<DocumentDetailTemplate documentId="doc-123" />);
    expect(screen.getByTestId('document-detail-error')).toBeInTheDocument();
    expect(screen.getByText('Document not found.')).toBeInTheDocument();
  });

  it('renders DocumentPipelineStepper without audio transcription step when document is processing', () => {
    vi.mocked(useDocumentDetail).mockReturnValue(
      buildMockHookReturn({
        document: {
          ...buildMockHookReturn().document!,
          status: RecordingStatus.EXTRACTING,
        },
      })
    );

    render(<DocumentDetailTemplate documentId="doc-123" />);

    expect(screen.getByTestId('document-pipeline-stepper')).toBeInTheDocument();
    expect(screen.getByTestId('document-pipeline-step-extracting')).toBeInTheDocument();
    expect(screen.getByTestId('document-pipeline-step-summarizing')).toBeInTheDocument();
    expect(screen.getByTestId('document-pipeline-step-indexing')).toBeInTheDocument();
    expect(screen.getByTestId('document-pipeline-step-completed')).toBeInTheDocument();
    expect(screen.queryByTestId('pipeline-step-transcription')).not.toBeInTheDocument();
  });

  it('renders failed DocumentPipelineStepper and calls handleRetry on retry click', () => {
    const handleRetryMock = vi.fn();
    vi.mocked(useDocumentDetail).mockReturnValue(
      buildMockHookReturn({
        document: {
          ...buildMockHookReturn().document!,
          status: RecordingStatus.FAILED,
          error_code: 'ERR_EXTRACTION_FAILED',
          error_message: 'Could not extract PDF text',
        },
        handleRetry: handleRetryMock,
      })
    );

    render(<DocumentDetailTemplate documentId="doc-123" />);

    expect(screen.getByTestId('document-pipeline-stepper')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('document-pipeline-retry-btn'));
    expect(handleRetryMock).toHaveBeenCalledTimes(1);
  });

  it('renders completed document header metadata, action buttons, summary, and extracted text search', () => {
    const handleDownloadMock = vi.fn();
    const setIsShareOpenMock = vi.fn();
    const setIsRegenerateOpenMock = vi.fn();
    const setIsDeleteOpenMock = vi.fn();

    vi.mocked(useDocumentDetail).mockImplementation(() => {
      const [activeTab, setActiveTab] = useState<DocumentDetailTabKey>('summary');
      return buildMockHookReturn({
        activeTab,
        setActiveTab,
        handleDownload: handleDownloadMock,
        setIsShareOpen: setIsShareOpenMock,
        setIsRegenerateOpen: setIsRegenerateOpenMock,
        setIsDeleteOpen: setIsDeleteOpenMock,
      });
    });

    render(<DocumentDetailTemplate documentId="doc-123" />);

    // Header metadata
    expect(screen.getByTestId('document-title')).toHaveTextContent('Q4 Architecture Spec');
    expect(screen.getByTestId('document-filename')).toHaveTextContent('q4-arch-spec.pdf');
    expect(screen.getByTestId('document-mime-type')).toHaveTextContent('application/pdf');
    expect(screen.getByTestId('document-file-size')).toHaveTextContent('2.0 MB');

    // Action buttons
    fireEvent.click(screen.getByTestId('download-document-btn'));
    expect(handleDownloadMock).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('open-share-dialog-btn'));
    expect(setIsShareOpenMock).toHaveBeenCalledWith(true);

    fireEvent.click(screen.getByTestId('header-regenerate-btn'));
    expect(setIsRegenerateOpenMock).toHaveBeenCalledWith(true);

    fireEvent.click(screen.getByTestId('delete-document-btn'));
    expect(setIsDeleteOpenMock).toHaveBeenCalledWith(true);

    // No audio player
    expect(screen.queryByTestId('sticky-audio-player-container')).not.toBeInTheDocument();

    // Summary tab active initially
    expect(screen.getByTestId('mock-summary-viewer')).toBeInTheDocument();

    // Switch to Extracted Text tab
    fireEvent.click(screen.getByTestId('tab-trigger-extracted-text'));
    expect(screen.getByTestId('document-text-viewer')).toBeInTheDocument();
    expect(screen.getByTestId('document-section-card-seg-1')).toBeInTheDocument();
    expect(screen.getByTestId('document-section-card-seg-2')).toBeInTheDocument();

    // Client-side search filter
    const searchInput = screen.getByTestId('document-text-search');
    fireEvent.change(searchInput, { target: { value: 'RabbitMQ' } });
    expect(screen.queryByTestId('document-section-card-seg-1')).not.toBeInTheDocument();
    expect(screen.getByTestId('document-section-card-seg-2')).toBeInTheDocument();

    // Ask AI on extracted text section
    fireEvent.click(screen.getByTestId('document-section-ask-ai-seg-2'));
    expect(mockSetIsChatOpen).toHaveBeenCalledWith(true);
    expect(mockSendMessage).toHaveBeenCalledTimes(1);
  });
});
