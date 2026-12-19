import { describe, it, expect, vi, afterEach } from 'vitest';
import { NextResponse } from 'next/server';
import { POST } from './route';
import { calendarController } from '@/server/controllers/calendar.controller';

describe('POST /api/calendar/events/[id]/recordings', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('delegates to calendarController.addEventRecording with event id', async () => {
    const mockRes = NextResponse.json({ status: 'success', message: 'Linked' }, { status: 200 });
    const spy = vi.spyOn(calendarController, 'addEventRecording').mockResolvedValue(mockRes);

    const req = new Request('http://localhost/api/calendar/events/evt-1/recordings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ recording_id: 'rec-123' }),
    });

    const res = await POST(req, { params: Promise.resolve({ id: 'evt-1' }) });
    expect(spy).toHaveBeenCalledWith(req, 'evt-1');
    expect(res.status).toBe(200);
  });
});
