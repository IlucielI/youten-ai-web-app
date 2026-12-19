import { calendarController } from '@/server/controllers/calendar.controller';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return calendarController.addEventRecording(req, id);
}
