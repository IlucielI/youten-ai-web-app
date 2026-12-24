import { env, isTest } from '@/server/config';
import {
  OWNERSHIP_TOKEN_HEADER,
  RecordingStatus,
  ResponseCode,
  ResponseStatus,
  SseEvent,
} from '@/server/constants';
import { RecordingChatRequestSchema } from '@/server/schemas/chat.schema';
import { resolveBffStreamAuth, unauthorizedRefreshResponse } from './stream-auth';

const SHARE_TOKEN_HEADER = 'x-share-token';
const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

export const SSE_HEADERS: Record<string, string> = {
  'Content-Type': 'text/event-stream',
  'Cache-Control': 'no-cache, no-transform',
  Connection: 'keep-alive',
  'X-Accel-Buffering': 'no',
};

export const JSON_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json',
};

export interface ProgressStageItem {
  status: string;
  stage: string;
  progress: number;
  message: string;
}

export interface ProgressSseOptions {
  id: string;
  upstreamPath: string;
  notFoundMessage: string;
  completedMessage: string;
  defaultFailedMessage: string;
  mockStages: ProgressStageItem[];
  fetchDetail: (
    id: string,
    token?: string
  ) => Promise<{
    data?: {
      status?: string;
      error_code?: string | null;
      error_message?: string | null;
    } | null;
  }>;
}

export interface ChatSsePostOptions {
  id: string;
  upstreamPath: string;
  upstreamErrorFallback?: string;
  mockTokens?: string[];
  mockCitations?: string[];
}

export interface ChatHistoryGetOptions {
  id: string;
  upstreamPath: string;
}

function isValidResourceId(id: string): boolean {
  return SAFE_ID_REGEX.test(id);
}

function extractChatTokens(req: Request, bodyToken?: string, bodyShareToken?: string) {
  const url = new URL(req.url);
  const token =
    req.headers.get(OWNERSHIP_TOKEN_HEADER) ||
    url.searchParams.get('token') ||
    url.searchParams.get('ownership_token') ||
    bodyToken ||
    undefined;

  const shareToken =
    req.headers.get(SHARE_TOKEN_HEADER) ||
    url.searchParams.get('share_token') ||
    bodyShareToken ||
    undefined;

  return { token, shareToken };
}

export function shouldProxyUpstream(): boolean {
  return Boolean(!isTest && !env.MOCK_CORE_API && env.CORE_API_URL);
}

function buildUpstreamUrl(path: string): string {
  return `${env.CORE_API_URL.replace(/\/$/, '')}${path}`;
}

async function buildUpstreamProxyHeaders(
  req: Request,
  accept: string,
  token?: string,
  shareToken?: string,
  contentType?: string
): Promise<{ headers: Record<string, string>; errorResponse?: Response }> {
  const { headers: authHeaders, requiresRefresh } = await resolveBffStreamAuth({
    req,
    allowAnon: true,
    forwardOwnershipFromGuestCookie: true,
  });
  if (requiresRefresh) {
    return { headers: {}, errorResponse: unauthorizedRefreshResponse() };
  }

  const headers: Record<string, string> = {
    Accept: accept,
    ...authHeaders,
  };
  if (contentType) headers['Content-Type'] = contentType;
  if (token) headers[OWNERSHIP_TOKEN_HEADER] = token;
  if (shareToken) headers[SHARE_TOKEN_HEADER] = shareToken;

  return { headers };
}

export async function handleProgressSseGet(
  req: Request,
  options: ProgressSseOptions
): Promise<Response> {
  if (!isValidResourceId(options.id)) {
    return new Response(JSON.stringify({ error: 'Invalid resource ID' }), {
      status: 400,
      headers: JSON_HEADERS,
    });
  }

  const url = new URL(req.url);
  const token =
    url.searchParams.get('ownership_token') ||
    url.searchParams.get('token') ||
    req.headers.get(OWNERSHIP_TOKEN_HEADER) ||
    undefined;
  const isFastMode = url.searchParams.get('fast') === 'true';
  const shouldFail = url.searchParams.get('fail') === 'true';

  if (shouldProxyUpstream()) {
    return proxyProgressUpstream(req, options.upstreamPath, options.notFoundMessage, token);
  }

  let initialDetail: {
    status?: string;
    error_code?: string | null;
    error_message?: string | null;
  } | null | undefined;

  try {
    const res = await options.fetchDetail(options.id, token);
    initialDetail = res.data;
  } catch {
    return new Response(JSON.stringify({ error: options.notFoundMessage }), {
      status: 404,
      headers: JSON_HEADERS,
    });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const sendEvent = (data: unknown) => {
        try {
          controller.enqueue(
            encoder.encode(`event: ${SseEvent.PROGRESS}\ndata: ${JSON.stringify(data)}\n\n`)
          );
        } catch {
          // Stream might be closed
        }
      };

      if (initialDetail?.status === RecordingStatus.COMPLETED) {
        sendEvent({
          status: RecordingStatus.COMPLETED,
          stage: 'completed',
          progress: 100,
          message: options.completedMessage,
        });
        controller.close();
        return;
      }

      if (shouldFail || initialDetail?.status === RecordingStatus.FAILED) {
        sendEvent({
          status: RecordingStatus.FAILED,
          stage: 'failed',
          progress: 45,
          message: initialDetail?.error_message || options.defaultFailedMessage,
          errorCode: initialDetail?.error_code || 'ERR_PIPELINE_FAILED',
          errorMessage: initialDetail?.error_message || options.defaultFailedMessage,
        });
        controller.close();
        return;
      }

      const delay = isFastMode ? 50 : 800;
      for (let i = 0; i < options.mockStages.length; i++) {
        if (req.signal.aborted) break;
        sendEvent(options.mockStages[i]);
        if (i < options.mockStages.length - 1) {
          await new Promise((resolve) => setTimeout(resolve, delay));
        }
      }

      try {
        controller.close();
      } catch {
        // Already closed
      }
    },
  });

  return new Response(stream, { headers: SSE_HEADERS });
}

async function proxyProgressUpstream(
  req: Request,
  upstreamPath: string,
  notFoundMessage: string,
  token?: string
): Promise<Response> {
  const queryString = token ? `?${new URLSearchParams({ token }).toString()}` : '';
  const upstreamUrl = `${buildUpstreamUrl(upstreamPath)}${queryString}`;

  const { headers, errorResponse } = await buildUpstreamProxyHeaders(req, 'text/event-stream', token);
  if (errorResponse) {
    return errorResponse;
  }

  try {
    const upstreamRes = await fetch(upstreamUrl, {
      method: 'GET',
      headers,
      signal: req.signal,
    });

    if (!upstreamRes.ok) {
      const errorText = await upstreamRes.text().catch(() => '');
      return new Response(errorText || JSON.stringify({ error: notFoundMessage }), {
        status: upstreamRes.status,
        headers: JSON_HEADERS,
      });
    }

    return new Response(upstreamRes.body, { status: 200, headers: SSE_HEADERS });
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : 'Upstream SSE connection failed';
    return new Response(JSON.stringify({ error: errorMsg }), {
      status: 502,
      headers: JSON_HEADERS,
    });
  }
}

export async function handleChatSsePost(
  req: Request,
  options: ChatSsePostOptions
): Promise<Response> {
  if (!isValidResourceId(options.id)) {
    return new Response(JSON.stringify({ error: 'Invalid resource ID' }), {
      status: 400,
      headers: JSON_HEADERS,
    });
  }

  let bodyJson: unknown;
  try {
    bodyJson = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON body' }), {
      status: 400,
      headers: JSON_HEADERS,
    });
  }

  const parsed = RecordingChatRequestSchema.safeParse(bodyJson);
  if (!parsed.success) {
    return new Response(
      JSON.stringify({ error: parsed.error.issues[0]?.message || 'Validation error' }),
      { status: 400, headers: JSON_HEADERS }
    );
  }

  const { token, shareToken } = extractChatTokens(
    req,
    parsed.data.ownership_token,
    parsed.data.share_token
  );

  if (shouldProxyUpstream()) {
    return proxyChatPostUpstream(req, options, parsed.data, token, shareToken);
  }

  const encoder = new TextEncoder();
  const mockTokens = options.mockTokens ?? [
    'Berdasarkan pembahasan pada rekaman ini, ',
    'tim menyepakati beberapa poin penting.\n\n',
    'Arsitektur dan timeline telah diselaraskan dengan baik [00:15].',
  ];
  const mockCitations = options.mockCitations ?? ['00:15'];

  const stream = new ReadableStream({
    async start(controller) {
      const sessionId = parsed.data.session_id || '00000000-0000-0000-0000-000000000001';
      controller.enqueue(
        encoder.encode(`event: session\ndata: ${JSON.stringify({ session_id: sessionId })}\n\n`)
      );
      for (const tokenStr of mockTokens) {
        controller.enqueue(
          encoder.encode(`event: ${SseEvent.TOKEN}\ndata: ${JSON.stringify({ token: tokenStr })}\n\n`)
        );
      }
      const donePayload = {
        message_id: '00000000-0000-0000-0000-000000000001',
        session_id: sessionId,
        content: mockTokens.join(''),
        citations: mockCitations,
        retrieved_chunk_ids: ['chunk-1'],
      };
      controller.enqueue(
        encoder.encode(`event: ${SseEvent.DONE}\ndata: ${JSON.stringify(donePayload)}\n\n`)
      );
      controller.close();
    },
  });

  return new Response(stream, { status: 200, headers: SSE_HEADERS });
}

export interface SsePostProxyOptions {
  upstreamPath: string;
  body: unknown;
  token?: string;
  shareToken?: string;
  errorFallback?: string;
  logLabel?: string;
}

export async function proxySsePostUpstream(
  req: Request,
  options: SsePostProxyOptions
): Promise<Response> {
  const { headers, errorResponse } = await buildUpstreamProxyHeaders(
    req,
    'text/event-stream',
    options.token,
    options.shareToken,
    'application/json'
  );
  if (errorResponse) {
    return errorResponse;
  }

  try {
    const upstreamRes = await fetch(buildUpstreamUrl(options.upstreamPath), {
      method: 'POST',
      headers,
      body: JSON.stringify(options.body),
      signal: req.signal,
    });

    if (!upstreamRes.ok) {
      const errorText = await upstreamRes.text().catch(() => '');
      if (options.logLabel) {
        console.error(options.logLabel, upstreamRes.status, errorText);
      }
      return new Response(
        errorText ||
          JSON.stringify({
            error: options.errorFallback || 'Gagal terhubung ke layanan chat',
          }),
        { status: upstreamRes.status, headers: JSON_HEADERS }
      );
    }

    return new Response(upstreamRes.body, { status: 200, headers: SSE_HEADERS });
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : 'Upstream error';
    return new Response(JSON.stringify({ error: errorMsg }), {
      status: 502,
      headers: JSON_HEADERS,
    });
  }
}

async function proxyChatPostUpstream(
  req: Request,
  options: ChatSsePostOptions,
  data: {
    message: string;
    conversation_history?: unknown;
    session_id?: string;
  },
  token?: string,
  shareToken?: string
): Promise<Response> {
  return proxySsePostUpstream(req, {
    upstreamPath: options.upstreamPath,
    body: {
      message: data.message,
      conversation_history: data.conversation_history,
      ownership_token: token,
      session_id: data.session_id,
      share_token: shareToken,
    },
    token,
    shareToken,
    errorFallback: options.upstreamErrorFallback,
  });
}

export async function handleChatHistoryGet(
  req: Request,
  options: ChatHistoryGetOptions
): Promise<Response> {
  if (!isValidResourceId(options.id)) {
    return new Response(JSON.stringify({ error: 'Invalid resource ID' }), {
      status: 400,
      headers: JSON_HEADERS,
    });
  }

  const url = new URL(req.url);
  const sessionId = url.searchParams.get('session_id');

  if (!sessionId) {
    return new Response(
      JSON.stringify({ error: 'Parameter session_id wajib disertakan' }),
      { status: 400, headers: JSON_HEADERS }
    );
  }

  const { token, shareToken } = extractChatTokens(req);

  if (shouldProxyUpstream()) {
    const upstreamUrl = new URL(buildUpstreamUrl(options.upstreamPath));
    upstreamUrl.searchParams.set('session_id', sessionId);
    if (shareToken) {
      upstreamUrl.searchParams.set('share_token', shareToken);
    }

    const { headers, errorResponse } = await buildUpstreamProxyHeaders(
      req,
      'application/json',
      token,
      shareToken
    );
    if (errorResponse) {
      return errorResponse;
    }

    try {
      const upstreamRes = await fetch(upstreamUrl.toString(), {
        method: 'GET',
        headers,
        signal: req.signal,
      });

      const bodyText = await upstreamRes.text();
      return new Response(bodyText, {
        status: upstreamRes.status,
        headers: JSON_HEADERS,
      });
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Upstream error';
      return new Response(JSON.stringify({ error: errorMsg }), {
        status: 502,
        headers: JSON_HEADERS,
      });
    }
  }

  return new Response(
    JSON.stringify({
      status: ResponseStatus.SUCCESS,
      code: ResponseCode.SUCCESS,
      message: 'chat history retrieved successfully',
      data: [],
      timestamp: new Date().toISOString(),
    }),
    { status: 200, headers: JSON_HEADERS }
  );
}
