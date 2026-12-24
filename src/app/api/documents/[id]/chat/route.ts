import { handleChatHistoryGet, handleChatSsePost } from '@/server/utils/bff-stream-proxy';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return handleChatSsePost(req, {
    id,
    upstreamPath: `/v1/documents/${id}/chat`,
    mockTokens: [
      'Berdasarkan isi dokumen ini, ',
      'terdapat beberapa poin utama yang dirangkum.\n\n',
      'Referensi terkait tercantum pada bagian awal dokumen [Page 1].',
    ],
    mockCitations: ['Page 1'],
  });
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return handleChatHistoryGet(req, {
    id,
    upstreamPath: `/v1/documents/${id}/chat`,
  });
}
