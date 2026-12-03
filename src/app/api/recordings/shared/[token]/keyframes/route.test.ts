import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GET } from './route';
import { recordingController } from '@/server/controllers/recording.controller';
import { NextResponse } from 'next/server';

vi.mock('@/server/controllers/recording.controller', () => ({
  recordingController: {
    getSharedKeyframes: vi.fn(),
  },
}));

describe('GET /api/recordings/shared/[token]/keyframes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('delegates to recordingController.getSharedKeyframes with the extracted token', async () => {
    const mockResponse = NextResponse.json({
      status: 'SUCCESS',
      code: 'OK',
      message: 'Retrieved',
      data: [],
    });

    vi.mocked(recordingController.getSharedKeyframes).mockResolvedValueOnce(mockResponse);

    const req = new Request('http://localhost/api/recordings/shared/token-abc-123/keyframes');
    const res = await GET(req, { params: Promise.resolve({ token: 'token-abc-123' }) });

    expect(recordingController.getSharedKeyframes).toHaveBeenCalledWith(req, 'token-abc-123');
    expect(res).toBe(mockResponse);
  });
});
