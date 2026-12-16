import { describe, it, expect, vi } from 'vitest';
import { RecordingService } from './recording.service';
import { IRecordingRepository } from '../repositories/recording.repository.interface';
import { ResponseStatus, ResponseCode } from '../constants';

describe('RecordingService', () => {
  const mockRepo: IRecordingRepository = {
    presignUpload: vi.fn().mockResolvedValue({
      status: ResponseStatus.SUCCESS,
      code: ResponseCode.SUCCESS,
      message: 'Presigned URL generated',
      data: {
        upload_url: 'https://s3.amazonaws.com/test-bucket/test.mp3',
        object_key: 'uploads/test.mp3',
        filename: 'test.mp3',
      },
      timestamp: new Date().toISOString(),
    }),
    uploadRecording: vi.fn().mockResolvedValue({
      status: ResponseStatus.SUCCESS,
      code: ResponseCode.SUCCESS,
      message: 'Recording queued',
      data: {
        id: '11111111-1111-4111-8111-111111111111',
        title: 'Meeting Test',
        original_filename: 'test.mp3',
        file_size_bytes: 1024,
        status: 'PENDING',
        selected_template: 'GENERAL',
        output_language: 'id',
        is_guest: true,
        ownership_token: 'token-guest-123',
        created_at: new Date().toISOString(),
      },
      timestamp: new Date().toISOString(),
    }),
    importUrl: vi.fn().mockResolvedValue({
      status: ResponseStatus.SUCCESS,
      code: ResponseCode.SUCCESS,
      message: 'URL import queued',
      data: {
        id: '22222222-2222-4222-8222-222222222222',
        title: 'Podcast Import',
        original_filename: 'podcast.mp3',
        file_size_bytes: 2048,
        status: 'QUEUED',
        selected_template: 'GENERAL',
        output_language: 'id',
        is_guest: true,
        ownership_token: 'token-guest-456',
        created_at: new Date().toISOString(),
      },
      timestamp: new Date().toISOString(),
    }),
    getRecordingDetail: vi.fn(),
    listRecordings: vi.fn(),
    deleteRecording: vi.fn(),
    claimRecording: vi.fn(),
    claimBulk: vi.fn(),
    toggleShare: vi.fn(),
    getSharedRecording: vi.fn(),
    retryRecording: vi.fn(),
    updateSpeakers: vi.fn(),
    regenerateSummary: vi.fn(),
    updateTranscriptSegment: vi.fn(),
    getKeyframes: vi.fn(),
    getSharedKeyframes: vi.fn(),
  };

  const service = new RecordingService(mockRepo);

  it('delegates presignUpload to repository', async () => {
    const res = await service.presignUpload({
      filename: 'meeting.mp3',
      content_type: 'audio/mpeg',
    });

    expect(mockRepo.presignUpload).toHaveBeenCalledWith({
      filename: 'meeting.mp3',
      content_type: 'audio/mpeg',
    });
    expect(res.data?.upload_url).toBe('https://s3.amazonaws.com/test-bucket/test.mp3');
  });

  it('delegates uploadRecording to repository', async () => {
    const res = await service.uploadRecording({
      filename: 'meeting.mp3',
      object_key: 'uploads/meeting.mp3',
      title: 'Sprint Planning',
    });

    expect(mockRepo.uploadRecording).toHaveBeenCalledWith({
      filename: 'meeting.mp3',
      object_key: 'uploads/meeting.mp3',
      title: 'Sprint Planning',
    });
    expect(res.data?.id).toBe('11111111-1111-4111-8111-111111111111');
  });

  it('delegates importUrl to repository', async () => {
    const res = await service.importUrl({
      url: 'https://example.com/audio.mp3',
      title: 'Online Webinar',
    });

    expect(mockRepo.importUrl).toHaveBeenCalledWith({
      url: 'https://example.com/audio.mp3',
      title: 'Online Webinar',
    });
    expect(res.data?.id).toBe('22222222-2222-4222-8222-222222222222');
  });

  it('delegates claimRecording to repository', async () => {
    mockRepo.claimRecording = vi.fn().mockResolvedValue({
      status: ResponseStatus.SUCCESS,
      code: ResponseCode.SUCCESS,
      message: 'Claim success',
      data: { claimed: true },
      timestamp: new Date().toISOString(),
    });

    const res = await service.claimRecording('rec-123');
    expect(mockRepo.claimRecording).toHaveBeenCalledWith('rec-123');
    expect(res.data?.claimed).toBe(true);
  });

  it('delegates claimBulk to repository', async () => {
    mockRepo.claimBulk = vi.fn().mockResolvedValue({
      status: ResponseStatus.SUCCESS,
      code: ResponseCode.SUCCESS,
      message: 'Bulk claim success',
      data: { claimed_count: 2, recording_ids: ['rec-1', 'rec-2'] },
      timestamp: new Date().toISOString(),
    });

    const res = await service.claimBulk({ tokens: ['tok-1', 'tok-2'] });
    expect(mockRepo.claimBulk).toHaveBeenCalledWith({ tokens: ['tok-1', 'tok-2'] });
    expect(res.data?.claimed_count).toBe(2);
  });

  it('delegates listRecordings to repository', async () => {
    mockRepo.listRecordings = vi.fn().mockResolvedValue({
      status: ResponseStatus.SUCCESS,
      code: ResponseCode.SUCCESS,
      message: 'List success',
      data: [],
      pagination: {
        page: 1,
        limit: 10,
        totalItems: 0,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
      timestamp: new Date().toISOString(),
    });

    const res = await service.listRecordings({ page: 1, limit: 10 });
    expect(mockRepo.listRecordings).toHaveBeenCalledWith({ page: 1, limit: 10 });
    expect(res.pagination.totalItems).toBe(0);
  });

  it('delegates deleteRecording to repository', async () => {
    mockRepo.deleteRecording = vi.fn().mockResolvedValue({
      status: ResponseStatus.SUCCESS,
      code: ResponseCode.SUCCESS,
      message: 'Deleted successfully',
      timestamp: new Date().toISOString(),
    });

    const res = await service.deleteRecording('rec-123');
    expect(mockRepo.deleteRecording).toHaveBeenCalledWith('rec-123');
    expect(res.status).toBe(ResponseStatus.SUCCESS);
  });

  it('delegates updateTranscriptSegment to repository', async () => {
    mockRepo.updateTranscriptSegment = vi.fn().mockResolvedValue({
      status: ResponseStatus.SUCCESS,
      code: ResponseCode.SUCCESS,
      message: 'Segment updated',
      data: {
        id: 'seg-123',
        speaker_label: 'Speaker 0',
        speaker_name: 'Budi',
        start_time: 10,
        end_time: 15,
        text: 'Bekerja di bawah tekanan',
        sequence_order: 1,
      },
      timestamp: new Date().toISOString(),
    });

    const res = await service.updateTranscriptSegment('rec-123', 'seg-123', {
      text: 'Bekerja di bawah tekanan',
      ownership_token: 'token-abc',
    });
    expect(mockRepo.updateTranscriptSegment).toHaveBeenCalledWith('rec-123', 'seg-123', {
      text: 'Bekerja di bawah tekanan',
      ownership_token: 'token-abc',
    });
    expect(res.data?.text).toBe('Bekerja di bawah tekanan');
  });

  it('delegates listSummaryVersions to summary repository', async () => {
    const mockSummaryRepo = {
      regenerateSummary: vi.fn(),
      listSummaryVersions: vi.fn().mockResolvedValue({
        status: ResponseStatus.SUCCESS,
        code: ResponseCode.SUCCESS,
        message: 'Listed',
        data: [],
        timestamp: new Date().toISOString(),
      }),
      activateSummaryVersion: vi.fn(),
      updateSummaryVersion: vi.fn(),
    };

    const svc = new RecordingService(mockRepo, mockSummaryRepo);
    const res = await svc.listSummaryVersions('rec-123', 'tok-abc');
    expect(mockSummaryRepo.listSummaryVersions).toHaveBeenCalledWith('rec-123', 'tok-abc');
    expect(res.status).toBe(ResponseStatus.SUCCESS);
  });

  it('delegates activateSummaryVersion to summary repository', async () => {
    const mockSummaryRepo = {
      regenerateSummary: vi.fn(),
      listSummaryVersions: vi.fn(),
      activateSummaryVersion: vi.fn().mockResolvedValue({
        status: ResponseStatus.SUCCESS,
        code: ResponseCode.SUCCESS,
        message: 'Activated',
        data: { id: 'ver-1', version: 1, is_active: true },
        timestamp: new Date().toISOString(),
      }),
      updateSummaryVersion: vi.fn(),
    };

    const svc = new RecordingService(mockRepo, mockSummaryRepo);
    const res = await svc.activateSummaryVersion('rec-123', 'ver-1', 'tok-abc');
    expect(mockSummaryRepo.activateSummaryVersion).toHaveBeenCalledWith('rec-123', 'ver-1', 'tok-abc');
    expect(res.data?.is_active).toBe(true);
  });

  it('delegates updateSummaryVersion to summary repository', async () => {
    const mockSummaryRepo = {
      regenerateSummary: vi.fn(),
      listSummaryVersions: vi.fn(),
      activateSummaryVersion: vi.fn(),
      updateSummaryVersion: vi.fn().mockResolvedValue({
        status: ResponseStatus.SUCCESS,
        code: ResponseCode.SUCCESS,
        message: 'Updated',
        data: {
          id: 'ver-1',
          version: 1,
          structured_data: { meeting_title: 'New Title' },
          is_active: true,
        },
        timestamp: new Date().toISOString(),
      }),
    };

    const svc = new RecordingService(mockRepo, mockSummaryRepo);
    const payload = { structured_data: { meeting_title: 'New Title' } };
    const res = await svc.updateSummaryVersion('rec-123', 'ver-1', payload, 'tok-abc');
    expect(mockSummaryRepo.updateSummaryVersion).toHaveBeenCalledWith(
      'rec-123',
      'ver-1',
      payload,
      'tok-abc'
    );
    expect(res.data?.structured_data.meeting_title).toBe('New Title');
  });

  it('delegates getKeyframes to repository', async () => {
    mockRepo.getKeyframes = vi.fn().mockResolvedValue({
      status: ResponseStatus.SUCCESS,
      code: ResponseCode.SUCCESS,
      message: 'Keyframes retrieved',
      data: [
        {
          id: '33333333-3333-4333-8333-333333333333',
          recording_id: 'rec-123',
          timestamp_seconds: 10,
          timestamp_formatted: '00:10',
          s3_image_url: 'https://s3.example.com/kf.jpg',
          cue_type: 'SLIDE_CHANGE',
          title: 'Intro Slide',
          extracted_text: 'Welcome',
          visual_summary: 'Title slide',
          confidence: 0.9,
          sequence_order: 1,
          created_at: new Date().toISOString(),
        },
      ],
      timestamp: new Date().toISOString(),
    });

    const res = await service.getKeyframes('rec-123', 'tok-123', 'Bearer jwt');
    expect(mockRepo.getKeyframes).toHaveBeenCalledWith('rec-123', 'tok-123', 'Bearer jwt');
    expect(res.data).toHaveLength(1);
    expect(res.data?.[0].title).toBe('Intro Slide');
  });

  it('delegates getSharedKeyframes to repository', async () => {
    mockRepo.getSharedKeyframes = vi.fn().mockResolvedValue({
      status: ResponseStatus.SUCCESS,
      code: ResponseCode.SUCCESS,
      message: 'Shared keyframes retrieved',
      data: [],
      timestamp: new Date().toISOString(),
    });

    const res = await service.getSharedKeyframes('share-token-abc');
    expect(mockRepo.getSharedKeyframes).toHaveBeenCalledWith('share-token-abc');
    expect(res.status).toBe(ResponseStatus.SUCCESS);
  });
});
