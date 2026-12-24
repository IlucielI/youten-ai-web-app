import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as apiClient from './api-client';
import {
  uploadDocument,
  listDocuments,
  getDocumentDetail,
  deleteDocument,
  retryDocument,
  moveDocumentFolder,
  toggleDocumentShare,
  regenerateDocumentSummary,
  getDocumentChatHistory,
  listDocumentSummaries,
  activateDocumentSummary,
  updateDocumentSummary,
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
  });

  it('listDocuments calls GET /api/documents with query params', async () => {
    const spy = vi.spyOn(apiClient, 'apiFetchData').mockResolvedValue({ items: [], pagination: {} });

    await listDocuments({ page: 2, limit: 20, folder_id: 'folder-1' });
    expect(spy).toHaveBeenCalledWith('/api/documents?page=2&limit=20&folder_id=folder-1');
  });

  it('getDocumentDetail calls GET /api/documents/:id with ownership header', async () => {
    const spy = vi.spyOn(apiClient, 'apiFetchData').mockResolvedValue({ id: 'doc-1' });

    await getDocumentDetail('doc-1', 'tok-1');
    expect(spy).toHaveBeenCalledWith('/api/documents/doc-1', {
      headers: { 'x-ownership-token': 'tok-1' },
    });
  });

  it('deleteDocument calls DELETE /api/documents/:id', async () => {
    const spy = vi.spyOn(apiClient, 'apiFetch').mockResolvedValue({ status: 'success' });

    await deleteDocument('doc-1', 'tok-1');
    expect(spy).toHaveBeenCalledWith('/api/documents/doc-1', {
      method: 'DELETE',
      headers: { 'x-ownership-token': 'tok-1' },
    });
  });

  it('retryDocument calls POST /api/documents/:id/retry', async () => {
    const spy = vi.spyOn(apiClient, 'apiFetchData').mockResolvedValue({ id: 'doc-1', status: 'QUEUED' });

    await retryDocument('doc-1', 'tok-1');
    expect(spy).toHaveBeenCalledWith('/api/documents/doc-1/retry', {
      method: 'POST',
      headers: { 'x-ownership-token': 'tok-1' },
      body: JSON.stringify({ ownership_token: 'tok-1' }),
    });
  });

  it('moveDocumentFolder calls PATCH /api/documents/:id/folder', async () => {
    const spy = vi.spyOn(apiClient, 'apiFetch').mockResolvedValue({ status: 'success' });

    await moveDocumentFolder('doc-1', 'folder-2', 'ws-1');
    expect(spy).toHaveBeenCalledWith('/api/documents/doc-1/folder', {
      method: 'PATCH',
      body: JSON.stringify({ folder_id: 'folder-2', workspace_id: 'ws-1' }),
    });
  });

  it('toggleDocumentShare calls POST /api/documents/:id/share', async () => {
    const spy = vi
      .spyOn(apiClient, 'apiFetchData')
      .mockResolvedValue({ is_share_enabled: true, share_token: 'share-1' });

    await toggleDocumentShare('doc-1', true, 'tok-1');
    expect(spy).toHaveBeenCalledWith('/api/documents/doc-1/share', {
      method: 'POST',
      headers: { 'x-ownership-token': 'tok-1' },
      body: JSON.stringify({ is_share_enabled: true }),
    });
  });

  it('regenerateDocumentSummary calls POST /api/documents/:id/regenerate', async () => {
    const spy = vi.spyOn(apiClient, 'apiFetchData').mockResolvedValue({ id: 'sum-2', version: 2 });

    await regenerateDocumentSummary('doc-1', { template_category: 'GENERAL' }, 'tok-1');
    expect(spy).toHaveBeenCalledWith('/api/documents/doc-1/regenerate', {
      method: 'POST',
      headers: { 'x-ownership-token': 'tok-1' },
      body: JSON.stringify({ template_category: 'GENERAL' }),
    });
  });

  it('getDocumentChatHistory calls GET /api/documents/:id/chat', async () => {
    const spy = vi.spyOn(apiClient, 'apiFetchData').mockResolvedValue([]);

    const res = await getDocumentChatHistory('doc-1', 'sess-1', 'tok-1');
    expect(res).toEqual([]);
    expect(spy).toHaveBeenCalledWith('/api/documents/doc-1/chat?session_id=sess-1', {
      headers: { 'x-ownership-token': 'tok-1' },
    });
  });

  it('listDocumentSummaries, activateDocumentSummary, updateDocumentSummary call /api/documents/:id/summaries*', async () => {
    const spy = vi.spyOn(apiClient, 'apiFetchData').mockResolvedValue([]);
    await listDocumentSummaries('doc-1', 'tok-1');
    expect(spy).toHaveBeenCalledWith('/api/documents/doc-1/summaries', {
      headers: { 'x-ownership-token': 'tok-1' },
    });

    spy.mockResolvedValueOnce({ id: 'v2', version: 2 });
    await activateDocumentSummary('doc-1', 'v2', 'tok-1');
    expect(spy).toHaveBeenCalledWith('/api/documents/doc-1/summaries/v2/activate', {
      method: 'PATCH',
      headers: { 'x-ownership-token': 'tok-1' },
    });

    spy.mockResolvedValueOnce({ id: 'v2', version: 2 });
    await updateDocumentSummary('doc-1', 'v2', { structured_data: { title: 'x' } }, 'tok-1');
    expect(spy).toHaveBeenCalledWith('/api/documents/doc-1/summaries/v2', {
      method: 'PATCH',
      headers: { 'x-ownership-token': 'tok-1' },
      body: JSON.stringify({ structured_data: { title: 'x' } }),
    });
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
