import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockEnv = vi.hoisted(() => ({
  MOCK_CORE_API: false,
  USE_MOCK_DATA: false,
}));

vi.mock('@/server/config', () => ({
  env: mockEnv,
}));

import { GET } from './route';
import { httpClient } from '@/server/datasources/http';
import { mockDataService } from '@/server/datasources/mock';

describe('GET /api/usage/ai', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockEnv.MOCK_CORE_API = false;
    mockEnv.USE_MOCK_DATA = false;
  });

  it('forwards query params and auth/workspace headers to /v1/usage/ai when mock mode is disabled', async () => {
    const mockPayload = {
      status: 'success',
      code: 'SUCCESS',
      message: 'ok',
      data: {
        summary: {
          total_prompt_tokens: 100,
          total_completion_tokens: 50,
          total_tokens: 150,
          total_audio_seconds: 60,
          total_requests: 1,
        },
        daily_trend: [],
        breakdown: [],
        items: [],
        pagination: { page: 2, limit: 25, total_items: 1, total_pages: 1 },
      },
    };

    const getSpy = vi.spyOn(httpClient, 'get').mockResolvedValueOnce(mockPayload);

    const req = new Request(
      'http://localhost:3000/api/usage/ai?start_date=2026-10-01&end_date=2026-10-07&service_type=STT&workspace_id=ws-123&page=2&limit=25',
      {
        method: 'GET',
        headers: {
          authorization: 'Bearer test-token',
        },
      }
    );

    const res = await GET(req);
    expect(res.status).toBe(200);
    expect(getSpy).toHaveBeenCalledWith('/v1/usage/ai', {
      params: {
        start_date: '2026-10-01',
        end_date: '2026-10-07',
        service_type: 'STT',
        workspace_id: 'ws-123',
        page: 2,
        limit: 25,
      },
      headers: {
        authorization: 'Bearer test-token',
        'x-workspace-id': 'ws-123',
      },
    });

    const json = await res.json();
    expect(json.data.summary.total_tokens).toBe(150);
  });

  it('returns mock data when USE_MOCK_DATA is enabled', async () => {
    mockEnv.USE_MOCK_DATA = true;

    const mockSpy = vi.spyOn(mockDataService, 'getUserAIUsageStats');

    const req = new Request('http://localhost:3000/api/usage/ai?service_type=STT&page=1&limit=5', {
      method: 'GET',
    });

    const res = await GET(req);
    expect(res.status).toBe(200);
    expect(mockSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        service_type: 'STT',
        page: 1,
        limit: 5,
      })
    );

    const json = await res.json();
    expect(json.status).toBe('success');
    expect(json.data.summary).toBeDefined();
    expect(Array.isArray(json.data.daily_trend)).toBe(true);
    expect(Array.isArray(json.data.breakdown)).toBe(true);
    expect(Array.isArray(json.data.items)).toBe(true);
  });
});
