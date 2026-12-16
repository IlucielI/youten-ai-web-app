import { describe, it, expect, vi, afterEach } from 'vitest';
import { PATCH } from './route';
import { recordingController } from '@/server/controllers/recording.controller';
import { NextResponse } from 'next/server';

describe('/api/recordings/[id]/summaries/[versionId] routes', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('PATCH delegates to recordingController.updateSummary', async () => {
    const mockRes = NextResponse.json(
      { status: 'success', data: { id: 'ver-1', version: 1 } },
      { status: 200 }
    );
    const spy = vi.spyOn(recordingController, 'updateSummary').mockResolvedValue(mockRes);

    const req = new Request('http://localhost/api/recordings/rec-1/summaries/ver-1', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'x-ownership-token': 'tok-123',
      },
      body: JSON.stringify({
        structured_data: { meeting_title: 'Updated Meeting' },
      }),
    });

    const res = await PATCH(req, {
      params: Promise.resolve({ id: 'rec-1', versionId: 'ver-1' }),
    });
    expect(spy).toHaveBeenCalledWith(req, 'rec-1', 'ver-1');
    expect(res.status).toBe(200);
  });
});
