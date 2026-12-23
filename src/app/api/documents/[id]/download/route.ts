import { documentController } from '@/server/controllers/document.controller';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return documentController.getDownloadUrl(req, id);
}
