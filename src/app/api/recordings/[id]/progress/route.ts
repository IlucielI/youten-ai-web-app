import { recordingService } from '@/server/services/recording.service';
import { RecordingStatus, PipelineStageStatus } from '@/server/constants';
import { handleProgressSseGet } from '@/server/utils/bff-stream-proxy';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return handleProgressSseGet(req, {
    id,
    upstreamPath: `/v1/recordings/${id}/progress`,
    notFoundMessage: 'Recording not found',
    completedMessage: 'Recording processing completed and ready for review.',
    defaultFailedMessage: 'Unsupported audio format or pipeline connection interrupted.',
    fetchDetail: (recordingId, token) => recordingService.getRecordingDetail(recordingId, token),
    mockStages: [
      {
        status: RecordingStatus.EXTRACTING,
        stage: 'extraction',
        progress: 30,
        message: 'Validating file and extracting audio track...',
      },
      {
        status: RecordingStatus.TRANSCRIBING,
        stage: 'transcription',
        progress: 60,
        message: 'Transcribing speech and detecting speaker segments...',
      },
      {
        status: RecordingStatus.SUMMARIZING,
        stage: 'intelligence',
        progress: 85,
        message: 'Generating intelligent summary, action items, and insights...',
      },
      {
        status: RecordingStatus.COMPLETED,
        stage: PipelineStageStatus.COMPLETED,
        progress: 100,
        message: 'All processing stages completed. Redirecting to review screen...',
      },
    ],
  });
}
