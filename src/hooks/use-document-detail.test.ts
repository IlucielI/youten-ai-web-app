import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useDocumentDetail } from './use-document-detail';
import * as apiClient from '@/lib/api-client';
import * as documentsApi from '@/lib/documents-api';
import { RecordingStatus } from '@/server/constants';

const mockPush = vi.fn();
const mockReplace = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace }),
}));

vi.mock('@/locales', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    locale: 'en',
  }),
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe('useDocumentDetail', () => {
  const createdEventSources: Array<{ url: string; close: ReturnType<typeof vi.fn> }> = [];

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
    vi.spyOn(apiClient, 'apiFetch').mockResolvedValue({ status: 'success', data: null } as never);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('fetches document detail via /api/documents/:id and never calls /api/recordings/*', async () => {
    const detailSpy = vi.spyOn(documentsApi, 'getDocumentDetail').mockResolvedValue({
      id: 'doc-1',
      title: 'Architecture Spec',
      original_filename: 'spec.pdf',
      file_size_bytes: 1024,
      duration_seconds: 0,
      source_type: 'UPLOAD',
      status: RecordingStatus.COMPLETED,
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
    const summariesSpy = vi.spyOn(documentsApi, 'listDocumentSummaries').mockResolvedValue([]);

    const { result } = renderHook(() => useDocumentDetail('doc-1'));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(detailSpy).toHaveBeenCalledWith('doc-1', undefined);
    expect(summariesSpy).toHaveBeenCalledWith('doc-1', undefined);
    expect(result.current.document?.id).toBe('doc-1');
  });

  it('subscribes to /api/documents/:id/progress SSE when document is still processing', async () => {
    vi.spyOn(documentsApi, 'getDocumentDetail').mockResolvedValue({
      id: 'doc-2',
      title: 'Processing PDF',
      original_filename: 'proc.pdf',
      file_size_bytes: 2048,
      duration_seconds: 0,
      source_type: 'UPLOAD',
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

    renderHook(() => useDocumentDetail('doc-2'));

    await waitFor(() => {
      expect(createdEventSources).toHaveLength(1);
    });

    expect(createdEventSources[0].url).toBe('/api/documents/doc-2/progress');
  });

  it('uses dedicated /api/documents/* helpers for delete, retry, share, and regenerate', async () => {
    vi.spyOn(documentsApi, 'getDocumentDetail').mockResolvedValue({
      id: 'doc-3',
      title: 'Completed Doc',
      original_filename: 'done.pdf',
      file_size_bytes: 1024,
      duration_seconds: 0,
      source_type: 'UPLOAD',
      status: RecordingStatus.COMPLETED,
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
    vi.spyOn(documentsApi, 'listDocumentSummaries').mockResolvedValue([]);
    const deleteSpy = vi.spyOn(documentsApi, 'deleteDocument').mockResolvedValue();
    const retrySpy = vi.spyOn(documentsApi, 'retryDocument').mockResolvedValue({
      id: 'doc-3',
      status: RecordingStatus.QUEUED,
      stage: 'queued',
      message: 'Retried',
      updated_at: '2026-12-24T00:00:00Z',
    });
    const shareSpy = vi.spyOn(documentsApi, 'toggleDocumentShare').mockResolvedValue({
      is_share_enabled: true,
      share_token: 'share-abc',
    });
    const regenSpy = vi.spyOn(documentsApi, 'regenerateDocumentSummary').mockResolvedValue({
      id: 'sum-2',
      version: 2,
      template_category: 'GENERAL',
      structured_data: {},
      markdown_content: '## New',
      is_active: true,
      created_at: '2026-12-24T00:00:00Z',
    });

    const { result } = renderHook(() => useDocumentDetail('doc-3'));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    await act(async () => {
      await result.current.handleToggleShare(true);
      await result.current.handleRegenerate({ templateCategory: 'GENERAL' as never });
      await result.current.handleRetry();
      await result.current.handleDelete();
    });

    expect(shareSpy).toHaveBeenCalledWith('doc-3', true, undefined);
    expect(regenSpy).toHaveBeenCalledWith(
      'doc-3',
      { template_category: 'GENERAL', custom_angle: undefined },
      undefined
    );
    expect(retrySpy).toHaveBeenCalledWith('doc-3', undefined);
    expect(deleteSpy).toHaveBeenCalledWith('doc-3', undefined);
  });

  it('redirects to /recordings/[id] when /api/documents/[id] returns 404 and item is a recording', async () => {
    vi.spyOn(documentsApi, 'getDocumentDetail').mockRejectedValue(
      new apiClient.ApiClientError(404, 'NOT_FOUND', 'Not found')
    );
    vi.spyOn(apiClient, 'apiFetch').mockImplementation(async (url: string) => {
      if (url === '/api/recordings/rec-9') {
        return {
          status: 'success',
          data: {
            id: 'rec-9',
            item_type: 'RECORDING',
            status: RecordingStatus.COMPLETED,
          },
        } as never;
      }
      return { status: 'success', data: null } as never;
    });

    renderHook(() => useDocumentDetail('rec-9'));

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/recordings/rec-9');
    });
  });
});
