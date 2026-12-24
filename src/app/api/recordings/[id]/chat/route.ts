import { handleChatHistoryGet, handleChatSsePost } from '@/server/utils/bff-stream-proxy';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return handleChatSsePost(req, {
    id,
    upstreamPath: `/v1/recordings/${id}/chat`,
  });
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return handleChatHistoryGet(req, {
    id,
    upstreamPath: `/v1/recordings/${id}/chat`,
  });
}
