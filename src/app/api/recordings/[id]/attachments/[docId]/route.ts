import { documentController } from '@/server/controllers/document.controller';

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string; docId: string }> }
) {
  const { id, docId } = await params;
  return documentController.detach(req, id, docId);
}
