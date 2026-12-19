import { calendarController } from '@/server/controllers/calendar.controller';

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string; recordingId: string }> }
) {
  const { id, recordingId } = await params;
  return calendarController.removeEventRecording(req, id, recordingId);
}
