import { describe, it, expect, vi, afterEach } from 'vitest';
import { POST as retryPost } from '../retry/route';
import { PATCH as folderPatch } from '../folder/route';
import { POST as sharePost, PATCH as sharePatch } from '../share/route';
import { POST as regeneratePost } from '../regenerate/route';
import { documentController } from '@/server/controllers/document.controller';
import { NextResponse } from 'next/server';

describe('/api/documents/[id] action routes', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('POST /retry delegates to documentController.retry', async () => {
    const mockRes = NextResponse.json({ success: true }, { status: 200 });
    const spy = vi.spyOn(documentController, 'retry').mockResolvedValue(mockRes);

    const req = new Request('http://localhost/api/documents/doc-1/retry', { method: 'POST' });
    const res = await retryPost(req, { params: Promise.resolve({ id: 'doc-1' }) });

    expect(spy).toHaveBeenCalledWith(req, 'doc-1');
    expect(res.status).toBe(200);
  });

  it('PATCH /folder delegates to documentController.moveFolder', async () => {
    const mockRes = NextResponse.json({ success: true }, { status: 200 });
    const spy = vi.spyOn(documentController, 'moveFolder').mockResolvedValue(mockRes);

    const req = new Request('http://localhost/api/documents/doc-1/folder', {
      method: 'PATCH',
      body: JSON.stringify({ folder_id: null }),
    });
    const res = await folderPatch(req, { params: Promise.resolve({ id: 'doc-1' }) });

    expect(spy).toHaveBeenCalledWith(req, 'doc-1');
    expect(res.status).toBe(200);
  });

  it('POST /share and PATCH /share delegate to documentController.toggleShare', async () => {
    const mockRes = NextResponse.json({ success: true }, { status: 200 });
    const spy = vi.spyOn(documentController, 'toggleShare').mockResolvedValue(mockRes);

    const postReq = new Request('http://localhost/api/documents/doc-1/share', {
      method: 'POST',
      body: JSON.stringify({ is_share_enabled: true }),
    });
    const postRes = await sharePost(postReq, { params: Promise.resolve({ id: 'doc-1' }) });
    expect(spy).toHaveBeenCalledWith(postReq, 'doc-1');
    expect(postRes.status).toBe(200);

    const patchReq = new Request('http://localhost/api/documents/doc-1/share', {
      method: 'PATCH',
      body: JSON.stringify({ is_share_enabled: false }),
    });
    const patchRes = await sharePatch(patchReq, { params: Promise.resolve({ id: 'doc-1' }) });
    expect(spy).toHaveBeenCalledWith(patchReq, 'doc-1');
    expect(patchRes.status).toBe(200);
  });

  it('POST /regenerate delegates to documentController.regenerateSummary', async () => {
    const mockRes = NextResponse.json({ success: true }, { status: 200 });
    const spy = vi.spyOn(documentController, 'regenerateSummary').mockResolvedValue(mockRes);

    const req = new Request('http://localhost/api/documents/doc-1/regenerate', {
      method: 'POST',
      body: JSON.stringify({ template_category: 'GENERAL' }),
    });
    const res = await regeneratePost(req, { params: Promise.resolve({ id: 'doc-1' }) });

    expect(spy).toHaveBeenCalledWith(req, 'doc-1');
    expect(res.status).toBe(200);
  });
});
