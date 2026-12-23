import { documentController } from '@/server/controllers/document.controller';

export async function POST(req: Request) {
  return documentController.upload(req);
}
