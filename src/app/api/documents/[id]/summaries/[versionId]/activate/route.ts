import { documentController } from '@/server/controllers/document.controller';

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string; versionId: string }> }
) {
  const { id, versionId } = await params;
  return documentController.activateSummary(req, id, versionId);
}
