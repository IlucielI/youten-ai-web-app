import { documentController } from '@/server/controllers/document.controller';

export async function GET(req: Request) {
  return documentController.list(req);
}
