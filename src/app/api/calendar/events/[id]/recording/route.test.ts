import { describe, it, expect, vi, afterEach } from 'vitest';
import { NextResponse } from 'next/server';
import { PATCH } from './route';
import { calendarController } from '@/server/controllers/calendar.controller';

describe('PATCH /api/calendar/events/[id]/recording', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('delegates to calendarController.linkEventRecording with event id', async () => {
    const mockRes = NextResponse.json({ status: 'success', message: 'Updated' }, { status: 200 });
    const spy = vi.spyOn(calendarController, 'linkEventRecording').mockResolvedValue(mockRes);

    const req = new Request('http://localhost/api/calendar/events/evt-1/recording', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ recording_id: 'rec-123' }),
    });

    const res = await PATCH(req, { params: Promise.resolve({ id: 'evt-1' }) });
    expect(spy).toHaveBeenCalledWith(req, 'evt-1');
    expect(res.status).toBe(200);
  });
});
