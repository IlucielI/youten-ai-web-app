import { describe, it, expect, vi, afterEach } from 'vitest';
import { NextResponse } from 'next/server';
import { DELETE } from './route';
import { calendarController } from '@/server/controllers/calendar.controller';

describe('DELETE /api/calendar/events/[id]/recordings/[recordingId]', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('delegates to calendarController.removeEventRecording with event id and recording id', async () => {
    const mockRes = NextResponse.json({ status: 'success', message: 'Unlinked' }, { status: 200 });
    const spy = vi.spyOn(calendarController, 'removeEventRecording').mockResolvedValue(mockRes);

    const req = new Request('http://localhost/api/calendar/events/evt-1/recordings/rec-123', {
      method: 'DELETE',
    });

    const res = await DELETE(req, {
      params: Promise.resolve({ id: 'evt-1', recordingId: 'rec-123' }),
    });
    expect(spy).toHaveBeenCalledWith(req, 'evt-1', 'rec-123');
    expect(res.status).toBe(200);
  });
});
