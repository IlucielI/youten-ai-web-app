import { describe, it, expect, vi, afterEach } from 'vitest';
import { GET } from './route';
import { documentController } from '@/server/controllers/document.controller';
import { NextResponse } from 'next/server';

describe('GET /api/documents', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('delegates to documentController.list', async () => {
    const mockRes = NextResponse.json({ success: true, data: [] }, { status: 200 });
    const spy = vi.spyOn(documentController, 'list').mockResolvedValue(mockRes);

    const req = new Request('http://localhost/api/documents?page=1&limit=10', {
      method: 'GET',
    });

    const res = await GET(req);
    expect(spy).toHaveBeenCalledWith(req);
    expect(res.status).toBe(200);
  });
});
