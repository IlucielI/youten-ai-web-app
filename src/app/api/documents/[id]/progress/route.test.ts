import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GET } from './route';
import { documentService } from '@/server/services/document.service';
import { RecordingStatus } from '@/server/constants';

vi.mock('@/server/services/document.service', () => ({
  documentService: {
    getDocumentDetail: vi.fn(),
  },
}));

describe('GET /api/documents/[id]/progress', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 404 if document not found', async () => {
    vi.mocked(documentService.getDocumentDetail).mockRejectedValueOnce(new Error('Not found'));

    const req = new Request('http://localhost/api/documents/nonexistent/progress');
    const res = await GET(req, { params: Promise.resolve({ id: 'nonexistent' }) });

    expect(res.status).toBe(404);
    const json = await res.json();
    expect(json.error).toBe('Document not found');
  });

  it('returns text/event-stream headers and emits completed event for completed document', async () => {
    vi.mocked(documentService.getDocumentDetail).mockResolvedValueOnce({
      status: 'SUCCESS',
      code: 'OK',
      message: 'Found',
      data: {
        id: 'doc-done',
        title: 'Spec PDF',
        status: RecordingStatus.COMPLETED,
        created_at: new Date().toISOString(),
      },
      timestamp: new Date().toISOString(),
    } as never);

    const req = new Request('http://localhost/api/documents/doc-done/progress');
    const res = await GET(req, { params: Promise.resolve({ id: 'doc-done' }) });

    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('text/event-stream');
    expect(res.headers.get('Cache-Control')).toContain('no-cache');

    const text = await res.text();
    expect(text).toContain('"status":"COMPLETED"');
    expect(text).toContain('"progress":100');
  });

  it('streams progressive stages in fast mode', async () => {
    vi.mocked(documentService.getDocumentDetail).mockResolvedValueOnce({
      status: 'SUCCESS',
      code: 'OK',
      message: 'Found',
      data: {
        id: 'doc-in-progress',
        title: 'Processing PDF',
        status: RecordingStatus.PENDING,
        created_at: new Date().toISOString(),
      },
      timestamp: new Date().toISOString(),
    } as never);

    const req = new Request('http://localhost/api/documents/doc-in-progress/progress?fast=true');
    const res = await GET(req, { params: Promise.resolve({ id: 'doc-in-progress' }) });

    expect(res.status).toBe(200);
    const text = await res.text();
    expect(text).toContain('"status":"EXTRACTING"');
    expect(text).toContain('"status":"SUMMARIZING"');
    expect(text).toContain('"status":"COMPLETED"');
  });
});
