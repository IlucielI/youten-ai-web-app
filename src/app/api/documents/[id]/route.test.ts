import { describe, it, expect, vi, afterEach } from 'vitest';
import { GET, DELETE } from './route';
import { documentController } from '@/server/controllers/document.controller';
import { NextResponse } from 'next/server';

describe('/api/documents/[id] routes', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('GET delegates to documentController.getDetail', async () => {
    const mockRes = NextResponse.json({ success: true, data: { id: 'doc-1' } }, { status: 200 });
    const spy = vi.spyOn(documentController, 'getDetail').mockResolvedValue(mockRes);

    const req = new Request('http://localhost/api/documents/doc-1', { method: 'GET' });
    const res = await GET(req, { params: Promise.resolve({ id: 'doc-1' }) });

    expect(spy).toHaveBeenCalledWith(req, 'doc-1');
    expect(res.status).toBe(200);
  });

  it('DELETE delegates to documentController.delete', async () => {
    const mockRes = NextResponse.json({ success: true, message: 'Deleted' }, { status: 200 });
    const spy = vi.spyOn(documentController, 'delete').mockResolvedValue(mockRes);

    const req = new Request('http://localhost/api/documents/doc-1', { method: 'DELETE' });
    const res = await DELETE(req, { params: Promise.resolve({ id: 'doc-1' }) });

    expect(spy).toHaveBeenCalledWith(req, 'doc-1');
    expect(res.status).toBe(200);
  });
});
