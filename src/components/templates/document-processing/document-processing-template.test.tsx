import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { DocumentProcessingTemplate } from './document-processing-template';
import * as documentsApi from '@/lib/documents-api';
import * as apiClient from '@/lib/api-client';
import { ApiClientError } from '@/lib/api-client';
import { RecordingStatus, ItemType } from '@/server/constants/recording.constant';

const mockPush = vi.fn();
const mockReplace = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
  }),
  usePathname: () => '/documents/doc-1/processing',
}));

vi.mock('@/components/organisms/navbar', () => ({
  Navbar: () => <nav data-testid="mock-navbar" />,
}));

vi.mock('@/components/organisms/footer', () => ({
  Footer: () => <footer data-testid="mock-footer" />,
}));

describe('DocumentProcessingTemplate', () => {
  const createdEventSources: Array<{
    url: string;
    close: ReturnType<typeof vi.fn>;
    onmessage: ((event: MessageEvent) => void) | null;
    onerror: ((event: Event) => void) | null;
  }> = [];

  beforeEach(() => {
    vi.clearAllMocks();
    createdEventSources.length = 0;

    class MockEventSource {
      url: string;
      close = vi.fn();
      onmessage: ((event: MessageEvent) => void) | null = null;
      onerror: ((event: Event) => void) | null = null;
      addEventListener = vi.fn();

      constructor(url: string) {
        this.url = url;
        createdEventSources.push(this);
      }
    }

    vi.stubGlobal('EventSource', MockEventSource);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('renders 4-stage DocumentPipelineStepper, file metadata, back link, and auto-redirects on SSE COMPLETED', async () => {
    vi.spyOn(documentsApi, 'getDocumentDetail').mockResolvedValue({
      id: 'doc-1',
      title: 'Q4 Strategy',
      original_filename: 'q4-strategy.pdf',
      file_size_bytes: 204800,
      duration_seconds: 0,
      mime_type: 'application/pdf',
      source_type: 'UPLOAD',
      item_type: ItemType.DOCUMENT,
      status: RecordingStatus.EXTRACTING,
      selected_template: 'GENERAL',
      output_language: 'en',
      is_guest: false,
      consent_given: true,
      consent_version: '1.0',
      segments: [],
      chapters: [],
      highlights: [],
      created_at: '2026-12-24T00:00:00Z',
      updated_at: '2026-12-24T00:00:00Z',
    });

    render(<DocumentProcessingTemplate documentId="doc-1" />);

    expect(await screen.findByText('Q4 Strategy')).toBeInTheDocument();
    expect(screen.getByTestId('back-to-dashboard-link')).toHaveAttribute('href', '/dashboard');
    expect(screen.getByTestId('document-metadata-row')).toHaveTextContent('q4-strategy.pdf');
    expect(screen.getByTestId('document-pipeline-stepper')).toBeInTheDocument();
    expect(createdEventSources[0]?.url).toBe('/api/documents/doc-1/progress');

    vi.useFakeTimers();
    act(() => {
      createdEventSources[0]?.onmessage?.({
        data: JSON.stringify({ status: RecordingStatus.COMPLETED }),
      } as MessageEvent);
    });
    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(mockReplace).toHaveBeenCalledWith('/documents/doc-1');
  });

  it('calls retryDocument when FAILED and user clicks Retry', async () => {
    vi.spyOn(documentsApi, 'getDocumentDetail').mockResolvedValue({
      id: 'doc-2',
      title: 'Broken PDF',
      original_filename: 'broken.pdf',
      file_size_bytes: 1024,
      duration_seconds: 0,
      mime_type: 'application/pdf',
      source_type: 'UPLOAD',
      item_type: ItemType.DOCUMENT,
      status: RecordingStatus.FAILED,
      error_code: 'ERR_EXTRACTION_FAILED',
      error_message: 'Could not extract text',
      selected_template: 'GENERAL',
      output_language: 'en',
      is_guest: false,
      consent_given: true,
      consent_version: '1.0',
      segments: [],
      chapters: [],
      highlights: [],
      created_at: '2026-12-24T00:00:00Z',
      updated_at: '2026-12-24T00:00:00Z',
    });
    const retrySpy = vi.spyOn(documentsApi, 'retryDocument').mockResolvedValue({
      id: 'doc-2',
      status: RecordingStatus.QUEUED,
      stage: 'extracting',
      message: 'Retrying',
      updated_at: '2026-12-24T00:00:00Z',
    });

    render(<DocumentProcessingTemplate documentId="doc-2" />);

    const retryBtn = await screen.findByTestId('document-header-retry-btn');
    fireEvent.click(retryBtn);

    await waitFor(() => {
      expect(retrySpy).toHaveBeenCalledWith('doc-2', undefined);
    });
  });

  it('redirects to /recordings/[id]/processing when /api/documents/[id] returns 404 and item is a recording', async () => {
    vi.spyOn(documentsApi, 'getDocumentDetail').mockRejectedValue(
      new ApiClientError(404, 'NOT_FOUND', 'Not found')
    );
    vi.spyOn(apiClient, 'apiFetch').mockResolvedValue({
      status: 'success',
      data: {
        id: 'rec-1',
        item_type: ItemType.RECORDING,
        status: RecordingStatus.TRANSCRIBING,
      },
    } as never);

    render(<DocumentProcessingTemplate documentId="rec-1" />);

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/recordings/rec-1/processing');
    });
  });
});
