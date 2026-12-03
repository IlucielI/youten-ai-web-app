import { describe, it, expect, vi, afterEach } from 'vitest';
import { GET } from './route';
import { recordingController } from '@/server/controllers/recording.controller';
import { NextResponse } from 'next/server';

describe('/api/recordings/[id]/keyframes routes', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('GET delegates to recordingController.getKeyframes', async () => {
    const mockRes = NextResponse.json({ success: true, data: [] }, { status: 200 });
    const spy = vi.spyOn(recordingController, 'getKeyframes').mockResolvedValue(mockRes);

    const req = new Request('http://localhost/api/recordings/rec-1/keyframes', {
      method: 'GET',
    });

    const res = await GET(req, { params: Promise.resolve({ id: 'rec-1' }) });
    expect(spy).toHaveBeenCalledWith(req, 'rec-1');
    expect(res.status).toBe(200);
  });
});
