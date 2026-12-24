import { StreamWorkspaceChatSchema } from '@/server/schemas/workspace-chat.schema';
import {
  JSON_HEADERS,
  proxySsePostUpstream,
  shouldProxyUpstream,
  SSE_HEADERS,
} from '@/server/utils/bff-stream-proxy';

export async function POST(req: Request) {
  let bodyJson: unknown;
  try {
    bodyJson = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON body' }), {
      status: 400,
      headers: JSON_HEADERS,
    });
  }

  const parsed = StreamWorkspaceChatSchema.safeParse(bodyJson);
  if (!parsed.success) {
    return new Response(
      JSON.stringify({ error: parsed.error.issues[0]?.message || 'Validation error' }),
      {
        status: 400,
        headers: JSON_HEADERS,
      }
    );
  }

  // Upstream Core API real-time SSE streaming (when not in mock/test mode and CORE_API_URL is configured)
  if (shouldProxyUpstream()) {
    return proxySsePostUpstream(req, {
      upstreamPath: '/v1/chat/stream',
      body: {
        question: parsed.data.query,
        query: parsed.data.query,
        session_id: parsed.data.session_id,
        folder_id: parsed.data.folder_id,
      },
      errorFallback: 'Gagal terhubung ke layanan chat',
      logLabel: '[Stream Chat Upstream Error]',
    });
  }

  // Simulated SSE stream for test or mock mode
  const encoder = new TextEncoder();
  const mockTokens = [
    'Berdasarkan penelusuran lintas rekaman pada workspace Anda, ',
    'teridentifikasi beberapa poin kesepakatan dan tindakan lanjutan. ',
    'Tim sepakat melanjutkan fase migrasi ke arsitektur modular.',
  ];

  const stream = new ReadableStream({
    async start(controller) {
      // Emit simulated citations
      const mockCitations = [
        {
          recording_id: '11111111-1111-1111-1111-111111111111',
          recording_title: 'Sprint Retrospective & Roadmap',
          chunk_index: 0,
          snippet: 'Tim sepakat melanjutkan fase migrasi ke arsitektur modular.',
          start_time: 15.0,
          end_time: 45.0,
        },
      ];
      controller.enqueue(
        encoder.encode(`event: citations\ndata: ${JSON.stringify(mockCitations)}\n\n`)
      );

      for (const token of mockTokens) {
        controller.enqueue(
          encoder.encode(`event: token\ndata: ${JSON.stringify({ token })}\n\n`)
        );
      }

      controller.enqueue(
        encoder.encode(`event: done\ndata: {"status":"completed"}\n\n`)
      );
      controller.close();
    },
  });

  return new Response(stream, {
    status: 200,
    headers: SSE_HEADERS,
  });
}

