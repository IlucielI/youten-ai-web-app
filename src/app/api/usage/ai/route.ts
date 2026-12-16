import { NextResponse } from 'next/server';
import { env } from '@/server/config';
import { httpClient } from '@/server/datasources/http';
import { mockDataService } from '@/server/datasources/mock';
import { handleApiError } from '@/server/errors';
import { ResponseCode, ResponseStatus } from '@/server/constants';
import { ApiResponse, UserAIUsageStatsQuery, UserAIUsageStatsResponse } from '@/server/dtos';
import { WORKSPACE_ID_HEADER } from '@/server/constants/auth.constant';

function parsePositiveInt(value: string | null, fallback: number, max?: number): number {
  if (!value) return fallback;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return max ? Math.min(max, parsed) : parsed;
}

export async function GET(req: Request): Promise<NextResponse> {
  const requestId = req.headers.get('x-request-id') || crypto.randomUUID();

  try {
    const url = new URL(req.url);
    const sp = url.searchParams;

    const query: UserAIUsageStatsQuery = {
      start_date: sp.get('start_date') || undefined,
      end_date: sp.get('end_date') || undefined,
      service_type: sp.get('service_type') || undefined,
      workspace_id: sp.get('workspace_id') || undefined,
      page: parsePositiveInt(sp.get('page'), 1),
      limit: parsePositiveInt(sp.get('limit'), 10, 100),
    };

    if (env.MOCK_CORE_API || env.USE_MOCK_DATA) {
      const data = mockDataService.getUserAIUsageStats(query);
      return NextResponse.json({
        status: ResponseStatus.SUCCESS,
        code: ResponseCode.SUCCESS,
        message: 'AI usage statistics retrieved successfully',
        data,
      });
    }

    const params: Record<string, string | number> = {
      page: query.page ?? 1,
      limit: query.limit ?? 10,
    };
    if (query.start_date) params.start_date = query.start_date;
    if (query.end_date) params.end_date = query.end_date;
    if (query.service_type) params.service_type = query.service_type;
    if (query.workspace_id) params.workspace_id = query.workspace_id;

    const headers: Record<string, string> = {};
    const authHeader = req.headers.get('authorization');
    if (authHeader) {
      headers.authorization = authHeader;
    }
    const workspaceHeader = query.workspace_id || req.headers.get(WORKSPACE_ID_HEADER);
    if (workspaceHeader) {
      headers[WORKSPACE_ID_HEADER] = workspaceHeader;
    }

    const upstream = await httpClient.get<ApiResponse<UserAIUsageStatsResponse>>('/v1/usage/ai', {
      params,
      headers,
    });

    return NextResponse.json(upstream, { status: 200 });
  } catch (error) {
    return handleApiError(error, {
      requestId,
      context: { route: 'GET /api/usage/ai' },
    });
  }
}
