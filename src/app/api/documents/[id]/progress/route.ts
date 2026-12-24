import { documentService } from '@/server/services/document.service';
import { RecordingStatus, PipelineStageStatus } from '@/server/constants';
import { handleProgressSseGet } from '@/server/utils/bff-stream-proxy';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return handleProgressSseGet(req, {
    id,
    upstreamPath: `/v1/documents/${id}/progress`,
    notFoundMessage: 'Document not found',
    completedMessage: 'Document processing completed and ready for review.',
    defaultFailedMessage: 'Document extraction or processing pipeline encountered an issue.',
    fetchDetail: (docId, token) => documentService.getDocumentDetail(docId, token),
    mockStages: [
      {
        status: RecordingStatus.EXTRACTING,
        stage: 'extraction',
        progress: 35,
        message: 'Validating file and extracting document text...',
      },
      {
        status: RecordingStatus.SUMMARIZING,
        stage: 'intelligence',
        progress: 80,
        message: 'Generating intelligent summary, key points, and insights...',
      },
      {
        status: RecordingStatus.COMPLETED,
        stage: PipelineStageStatus.COMPLETED,
        progress: 100,
        message: 'All document processing stages completed.',
      },
    ],
  });
}
