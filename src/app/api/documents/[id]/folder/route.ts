import { documentController } from '@/server/controllers/document.controller';

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return documentController.moveFolder(req, id);
}
