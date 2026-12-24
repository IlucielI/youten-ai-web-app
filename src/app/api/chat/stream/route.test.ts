import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { POST } from './route';
import * as bffProxy from '@/server/utils/bff-stream-proxy';
import * as streamAuth from '@/server/utils/stream-auth';

describe('POST /api/chat/stream', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('returns 400 on invalid JSON body', async () => {
    const req = new Request('http://localhost/api/chat/stream', {
      method: 'POST',
      body: 'not-json',
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toBe('Invalid JSON body');
  });

  it('returns 400 on empty query', async () => {
    const req = new Request('http://localhost/api/chat/stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: '   ' }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toBe('Query cannot be empty');
  });

  it('returns simulated SSE stream with standardized SSE headers in test mode', async () => {
    const req = new Request('http://localhost/api/chat/stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: 'Ringkas rapat minggu ini' }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('text/event-stream');
    expect(res.headers.get('X-Accel-Buffering')).toBe('no');

    const text = await res.text();
    expect(text).toContain('event: citations');
    expect(text).toContain('event: token');
    expect(text).toContain('event: done');
  });

  it('returns 401 unauthorizedRefreshResponse via proxySsePostUpstream when requiresRefresh is true', async () => {
    vi.spyOn(bffProxy, 'shouldProxyUpstream').mockReturnValue(true);
    vi.spyOn(streamAuth, 'resolveBffStreamAuth').mockResolvedValue({
      headers: {},
      requiresRefresh: true,
    });

    const req = new Request('http://localhost/api/chat/stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: 'Siapa PIC sprint ini?' }),
    });

    const res = await POST(req);
    expect(res.status).toBe(401);
    const json = await res.json();
    expect(json.code).toBe('UNAUTHORIZED');
  });

  it('proxies upstream SSE stream with standardized SSE headers when shouldProxyUpstream is true', async () => {
    vi.spyOn(bffProxy, 'shouldProxyUpstream').mockReturnValue(true);
    vi.spyOn(streamAuth, 'resolveBffStreamAuth').mockResolvedValue({
      headers: { authorization: 'Bearer test-token' },
      requiresRefresh: false,
    });

    const encoder = new TextEncoder();
    const upstreamBody = new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode('event: token\ndata: {"token":"Halo"}\n\n'));
        controller.close();
      },
    });

    global.fetch = vi.fn().mockResolvedValue(
      new Response(upstreamBody, {
        status: 200,
        headers: { 'Content-Type': 'text/event-stream' },
      })
    );

    const req = new Request('http://localhost/api/chat/stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: 'Siapa PIC sprint ini?' }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('text/event-stream');
    expect(res.headers.get('X-Accel-Buffering')).toBe('no');

    const text = await res.text();
    expect(text).toContain('event: token');
    expect(text).toContain('"token":"Halo"');
  });
});
