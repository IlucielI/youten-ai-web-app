import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as apiClient from './api-client';
import {
  uploadDocument,
  getDocumentDownloadUrl,
  listRecordingAttachments,
  attachNewDocument,
  linkExistingDocument,
  detachDocument,
  listRecordings,
} from './documents-api';

describe('documents-api client', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('uploadDocument sends FormData to /api/documents/upload', async () => {
    const mockRes = {
      id: 'doc-1',
      title: 'Specs',
      original_filename: 'specs.pdf',
      item_type: 'DOCUMENT' as const,
      mime_type: 'application/pdf',
      file_size_bytes: 1024,
      status: 'COMPLETED',
      selected_template: 'GENERAL',
      output_language: 'en',
      is_guest: false,
      created_at: '2026-12-23T00:00:00Z',
    };
    const spy = vi.spyOn(apiClient, 'apiFetchData').mockResolvedValue(mockRes);

    const file = new File(['hello'], 'specs.pdf', { type: 'application/pdf' });
    const res = await uploadDocument({
      file,
      folder_id: 'folder-1',
      title: 'Specs',
      selected_template: 'GENERAL',
      output_language: 'en',
    });

    expect(res).toEqual(mockRes);
    expect(spy).toHaveBeenCalledWith(
      '/api/documents/upload',
      expect.objectContaining({
        method: 'POST',
        body: expect.any(FormData),
      })
    );
    const formData = spy.mock.calls[0][1]?.body as FormData;
    expect(formData.get('folder_id')).toBe('folder-1');
    expect(formData.get('title')).toBe('Specs');
    expect(formData.get('selected_template')).toBe('GENERAL');
    expect(formData.get('output_language')).toBe('en');
  });

  it('getDocumentDownloadUrl passes ownership_token when provided', async () => {
    const mockDownload = {
      download_url: 'https://s3.example.com/specs.pdf',
      filename: 'specs.pdf',
      mime_type: 'application/pdf',
    };
    const spy = vi.spyOn(apiClient, 'apiFetchData').mockResolvedValue(mockDownload);

    const res = await getDocumentDownloadUrl('doc-1', 'guest-tok');
    expect(res).toEqual(mockDownload);
    expect(spy).toHaveBeenCalledWith(
      '/api/documents/doc-1/download?ownership_token=guest-tok',
      { headers: { 'x-ownership-token': 'guest-tok' } }
    );
  });

  it('listRecordingAttachments returns attachments array', async () => {
    const spy = vi
      .spyOn(apiClient, 'apiFetchData')
      .mockResolvedValue({ attachments: [{ id: 'doc-1', title: 'Notes', original_filename: 'notes.md' }] });

    const res = await listRecordingAttachments('rec-1', 'tok-1');
    expect(res).toHaveLength(1);
    expect(res[0].id).toBe('doc-1');
    expect(spy).toHaveBeenCalledWith('/api/recordings/rec-1/attachments', {
      headers: { 'x-ownership-token': 'tok-1' },
    });
  });

  it('attachNewDocument posts FormData to /api/recordings/:id/attachments', async () => {
    const spy = vi
      .spyOn(apiClient, 'apiFetchData')
      .mockResolvedValue({ id: 'doc-2', title: 'Brief', original_filename: 'brief.docx' });

    const file = new File(['abc'], 'brief.docx', {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });
    const res = await attachNewDocument('rec-1', {
      file,
      title: 'Brief',
      output_language: 'id',
      ownership_token: 'tok-2',
    });

    expect(res.id).toBe('doc-2');
    expect(spy).toHaveBeenCalledWith(
      '/api/recordings/rec-1/attachments',
      expect.objectContaining({
        method: 'POST',
        body: expect.any(FormData),
        headers: { 'x-ownership-token': 'tok-2' },
      })
    );
  });

  it('linkExistingDocument posts JSON document_id', async () => {
    const spy = vi
      .spyOn(apiClient, 'apiFetchData')
      .mockResolvedValue({ id: 'doc-3', title: 'Existing', original_filename: 'existing.txt' });

    const res = await linkExistingDocument('rec-1', 'doc-3');
    expect(res.id).toBe('doc-3');
    expect(spy).toHaveBeenCalledWith('/api/recordings/rec-1/attachments/link', {
      method: 'POST',
      body: JSON.stringify({ document_id: 'doc-3' }),
    });
  });

  it('detachDocument calls DELETE on /api/recordings/:id/attachments/:docId', async () => {
    const spy = vi.spyOn(apiClient, 'apiFetch').mockResolvedValue({ status: 'success' });

    await detachDocument('rec-1', 'doc-3', 'tok-3');
    expect(spy).toHaveBeenCalledWith('/api/recordings/rec-1/attachments/doc-3', {
      method: 'DELETE',
      headers: { 'x-ownership-token': 'tok-3' },
    });
  });

  it('listRecordings forwards item_type filter param', async () => {
    const spy = vi.spyOn(apiClient, 'apiFetchData').mockResolvedValue({ items: [], pagination: {} });

    await listRecordings({ item_type: 'DOCUMENT', page: 2 });
    expect(spy).toHaveBeenCalledWith('/api/recordings?page=2&item_type=DOCUMENT');
  });
});
