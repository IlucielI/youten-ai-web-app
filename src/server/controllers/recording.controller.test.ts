import { describe, it, expect, vi } from 'vitest';
import { RecordingController } from './recording.controller';
import { IRecordingService } from '../services/recording.service.interface';
import { ResponseStatus, ResponseCode } from '../constants';

describe('RecordingController', () => {
  const mockService: IRecordingService = {
    presignUpload: vi.fn().mockResolvedValue({
      status: ResponseStatus.SUCCESS,
      code: ResponseCode.SUCCESS,
      message: 'Presign success',
      data: {
        upload_url: 'https://s3.amazonaws.com/test/audio.mp3',
        object_key: 'uploads/audio.mp3',
        filename: 'audio.mp3',
      },
      timestamp: new Date().toISOString(),
    }),
    uploadRecording: vi.fn().mockResolvedValue({
      status: ResponseStatus.SUCCESS,
      code: ResponseCode.SUCCESS,
      message: 'Upload success',
      data: {
        id: '11111111-1111-4111-8111-111111111111',
        title: 'Uploaded Audio',
        original_filename: 'audio.mp3',
        file_size_bytes: 5000,
        status: 'PENDING',
        selected_template: 'GENERAL',
        output_language: 'id',
        is_guest: true,
        ownership_token: 'token-guest-999',
        created_at: new Date().toISOString(),
      },
      timestamp: new Date().toISOString(),
    }),
    importUrl: vi.fn().mockResolvedValue({
      status: ResponseStatus.SUCCESS,
      code: ResponseCode.SUCCESS,
      message: 'Import success',
      data: {
        id: '22222222-2222-4222-8222-222222222222',
        title: 'Imported URL',
        original_filename: 'podcast.mp3',
        file_size_bytes: 8000,
        status: 'QUEUED',
        selected_template: 'GENERAL',
        output_language: 'id',
        is_guest: true,
        ownership_token: 'token-guest-888',
        created_at: new Date().toISOString(),
      },
      timestamp: new Date().toISOString(),
    }),
    getRecordingDetail: vi.fn(),
    retryRecording: vi.fn(),
    toggleShare: vi.fn(),
    getSharedRecording: vi.fn(),
    updateSpeakers: vi.fn(),
    claimRecording: vi.fn(),
    claimBulk: vi.fn(),
    listRecordings: vi.fn(),
    deleteRecording: vi.fn(),
    regenerateSummary: vi.fn(),
    listSummaryVersions: vi.fn(),
    activateSummaryVersion: vi.fn(),
    updateSummaryVersion: vi.fn(),
    updateTranscriptSegment: vi.fn(),
    getKeyframes: vi.fn(),
    getSharedKeyframes: vi.fn(),
  };

  const controller = new RecordingController(mockService);

  it('handles presign request and returns 200 with presigned data', async () => {
    const req = new Request('http://localhost/api/recordings/presign', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        filename: 'recording.mp3',
        content_type: 'audio/mpeg',
      }),
    });

    const res = await controller.presign(req);
    expect(res.status).toBe(200);

    const json = await res.json();
    expect(json.data.upload_url).toBe('https://s3.amazonaws.com/test/audio.mp3');
  });

  it('rejects presign request with invalid schema (missing filename)', async () => {
    const req = new Request('http://localhost/api/recordings/presign', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content_type: 'audio/mpeg',
      }),
    });

    const res = await controller.presign(req);
    expect(res.status).toBe(400);
  });

  it('handles upload request and forwards language and target_audience fields', async () => {
    const req = new Request('http://localhost/api/recordings/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        filename: 'audio.mp3',
        object_key: 'uploads/audio.mp3',
        title: 'Weekly Standup',
        source_language: 'auto',
        output_language: 'en',
        target_audience: 'Dev → PM',
      }),
    });

    const res = await controller.upload(req);
    expect(res.status).toBe(201);

    const json = await res.json();
    expect(json.data.id).toBe('11111111-1111-4111-8111-111111111111');
    expect(mockService.uploadRecording).toHaveBeenCalledWith(
      expect.objectContaining({
        source_language: 'auto',
        output_language: 'en',
        target_audience: 'Dev → PM',
      })
    );
  });

  it('handles import-url request and forwards language and target_audience fields', async () => {
    const req = new Request('http://localhost/api/recordings/import-url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: 'https://cdn.example.com/audio.mp3',
        title: 'Keynote Speech',
        source_language: 'id',
        output_language: 'en',
        target_audience: 'PM → Executive',
      }),
    });

    const res = await controller.importUrl(req);
    expect(res.status).toBe(201);

    const json = await res.json();
    expect(json.data.id).toBe('22222222-2222-4222-8222-222222222222');
    expect(mockService.importUrl).toHaveBeenCalledWith(
      expect.objectContaining({
        source_language: 'id',
        output_language: 'en',
        target_audience: 'PM → Executive',
      })
    );
  });

  it('rejects import-url with disallowed URL protocol', async () => {
    const req = new Request('http://localhost/api/recordings/import-url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: 'ftp://cdn.example.com/audio.mp3',
      }),
    });

    const res = await controller.importUrl(req);
    expect(res.status).toBe(400);
  });

  it('handles getDetail request and returns recording detail', async () => {
    mockService.getRecordingDetail = vi.fn().mockResolvedValue({
      status: ResponseStatus.SUCCESS,
      code: ResponseCode.SUCCESS,
      message: 'Detail retrieved',
      data: { id: 'test-rec-id', title: 'Test Recording', status: 'COMPLETED' },
      timestamp: new Date().toISOString(),
    });

    const req = new Request('http://localhost/api/recordings/test-rec-id', {
      method: 'GET',
    });

    const res = await controller.getDetail(req, 'test-rec-id');
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.id).toBe('test-rec-id');
  });

  it('handles retry request and returns 200 with resumed pipeline status', async () => {
    mockService.retryRecording = vi.fn().mockResolvedValue({
      status: ResponseStatus.SUCCESS,
      code: ResponseCode.SUCCESS,
      message: 'Retry initiated',
      data: {
        id: 'test-rec-id',
        status: 'TRANSCRIBING',
        stage: 'transcription',
        message: 'Resumed',
        updated_at: new Date().toISOString(),
      },
      timestamp: new Date().toISOString(),
    });

    const req = new Request('http://localhost/api/recordings/test-rec-id/retry', {
      method: 'POST',
    });

    const res = await controller.retry(req, 'test-rec-id');
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.status).toBe('TRANSCRIBING');
  });

  it('handles toggleShare request and returns updated share status', async () => {
    mockService.toggleShare = vi.fn().mockResolvedValue({
      status: ResponseStatus.SUCCESS,
      code: ResponseCode.SUCCESS,
      message: 'Share updated',
      data: {
        is_share_enabled: true,
        share_token: 'share-token-xyz',
        share_url: 'http://localhost/share/share-token-xyz',
      },
      timestamp: new Date().toISOString(),
    });

    const req = new Request('http://localhost/api/recordings/test-rec-id/share', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_share_enabled: true }),
    });

    const res = await controller.toggleShare(req, 'test-rec-id');
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.is_share_enabled).toBe(true);
  });

  it('handles updateSpeakers request and returns updated speaker mapping', async () => {
    mockService.updateSpeakers = vi.fn().mockResolvedValue({
      status: ResponseStatus.SUCCESS,
      code: ResponseCode.SUCCESS,
      message: 'Speakers updated',
      data: {
        updated_count: 2,
        speakers: { speaker_0: 'Budi Santoso', speaker_1: 'Siti Rahma' },
      },
      timestamp: new Date().toISOString(),
    });

    const req = new Request('http://localhost/api/recordings/test-rec-id/speakers', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        speakers: { speaker_0: 'Budi Santoso', speaker_1: 'Siti Rahma' },
      }),
    });

    const res = await controller.updateSpeakers(req, 'test-rec-id');
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.updated_count).toBe(2);
  });

  it('handles getShared request and returns shared recording data', async () => {
    mockService.getSharedRecording = vi.fn().mockResolvedValue({
      status: ResponseStatus.SUCCESS,
      code: ResponseCode.SUCCESS,
      message: 'Shared recording retrieved',
      data: {
        id: 'rec-shared-123',
        title: 'Shared Team Sync',
        duration_seconds: 120,
        selected_template: 'GENERAL',
        output_language: 'id',
        segments: [],
        chapters: [],
        highlights: [],
        created_at: new Date().toISOString(),
      },
      timestamp: new Date().toISOString(),
    });

    const req = new Request('http://localhost/api/recordings/shared/token-xyz');
    const res = await controller.getShared(req, 'token-xyz');
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.id).toBe('rec-shared-123');
    expect(json.data.title).toBe('Shared Team Sync');
  });

  it('handles claim single recording request', async () => {
    mockService.claimRecording = vi.fn().mockResolvedValue({
      status: ResponseStatus.SUCCESS,
      code: ResponseCode.SUCCESS,
      message: 'Claim success',
      data: { claimed: true },
      timestamp: new Date().toISOString(),
    });

    const req = new Request('http://localhost/api/recordings/rec-123/claim', {
      method: 'POST',
    });
    const res = await controller.claim(req, 'rec-123');
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.claimed).toBe(true);
  });

  it('handles claimBulk request and returns claimed summary', async () => {
    mockService.claimBulk = vi.fn().mockResolvedValue({
      status: ResponseStatus.SUCCESS,
      code: ResponseCode.SUCCESS,
      message: 'Bulk claim success',
      data: { claimed_count: 2, recording_ids: ['rec-1', 'rec-2'] },
      timestamp: new Date().toISOString(),
    });

    const req = new Request('http://localhost/api/recordings/claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tokens: ['tok-guest-1', 'tok-guest-2'] }),
    });
    const res = await controller.claimBulk(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.claimed_count).toBe(2);
  });

  it('handles list request with query params', async () => {
    mockService.listRecordings = vi.fn().mockResolvedValue({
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

    const req = new Request('http://localhost/api/recordings?page=1&limit=10&search=test&folder_id=11111111-1111-4111-a111-111111111111&workspace_id=22222222-2222-4222-a222-222222222222', {
      method: 'GET',
    });
    const res = await controller.list(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.pagination.totalItems).toBe(0);
    expect(mockService.listRecordings).toHaveBeenCalledWith(
      expect.objectContaining({
        search: 'test',
        folder_id: '11111111-1111-4111-a111-111111111111',
        workspace_id: '22222222-2222-4222-a222-222222222222',
      })
    );
  });

  it('handles delete request by id', async () => {
    mockService.deleteRecording = vi.fn().mockResolvedValue({
      status: ResponseStatus.SUCCESS,
      code: ResponseCode.SUCCESS,
      message: 'Deleted successfully',
      timestamp: new Date().toISOString(),
    });

    const req = new Request('http://localhost/api/recordings/rec-123', {
      method: 'DELETE',
    });
    const res = await controller.delete(req, 'rec-123');
    expect(res.status).toBe(200);
    expect(mockService.deleteRecording).toHaveBeenCalledWith('rec-123');
  });

  it('handles regenerateSummary request and calls recordingService', async () => {
    mockService.regenerateSummary = vi.fn().mockResolvedValue({
      status: ResponseStatus.SUCCESS,
      code: ResponseCode.SUCCESS,
      message: 'Summary regenerated',
      data: {
        id: 'ver-2',
        version: 2,
        template_category: 'MOM',
        custom_angle: 'Focus on deliverables',
        structured_data: {},
        markdown_content: 'New notes',
        is_active: true,
        created_at: new Date().toISOString(),
      },
      timestamp: new Date().toISOString(),
    });

    const req = new Request('http://localhost/api/recordings/rec-123/regenerate', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-ownership-token': 'token-abc',
      },
      body: JSON.stringify({
        template_category: 'MOM',
        custom_angle: 'Focus on deliverables',
        output_language: 'en',
        target_audience: 'Technical → Business',
      }),
    });

    const res = await controller.regenerateSummary(req, 'rec-123');
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.version).toBe(2);
    expect(mockService.regenerateSummary).toHaveBeenCalledWith(
      'rec-123',
      expect.objectContaining({
        template_category: 'MOM',
        output_language: 'en',
        target_audience: 'Technical → Business',
      }),
      'token-abc'
    );
  });

  it('handles updateSegment request and returns 200 with updated segment', async () => {
    mockService.updateTranscriptSegment = vi.fn().mockResolvedValue({
      status: ResponseStatus.SUCCESS,
      code: ResponseCode.SUCCESS,
      message: 'Transcript segment updated successfully',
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

    const req = new Request('http://localhost/api/recordings/rec-123/segments/seg-123', {
      method: 'PATCH',
      headers: {
        'content-type': 'application/json',
        'x-ownership-token': 'token-abc',
      },
      body: JSON.stringify({
        text: 'Bekerja di bawah tekanan',
      }),
    });

    const res = await controller.updateSegment(req, 'rec-123', 'seg-123');
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.text).toBe('Bekerja di bawah tekanan');
    expect(mockService.updateTranscriptSegment).toHaveBeenCalledWith(
      'rec-123',
      'seg-123',
      expect.objectContaining({
        text: 'Bekerja di bawah tekanan',
        ownership_token: 'token-abc',
      })
    );
  });

  it('handles listSummaries request and returns summary versions', async () => {
    mockService.listSummaryVersions = vi.fn().mockResolvedValue({
      status: ResponseStatus.SUCCESS,
      code: ResponseCode.SUCCESS,
      message: 'Summary versions retrieved',
      data: [
        {
          id: 'summary-1',
          version: 1,
          template_category: 'GENERAL',
          is_active: false,
          created_at: new Date().toISOString(),
        },
        {
          id: 'summary-2',
          version: 2,
          template_category: 'INTERVIEW',
          is_active: true,
          created_at: new Date().toISOString(),
        },
      ],
      timestamp: new Date().toISOString(),
    });

    const req = new Request('http://localhost/api/recordings/rec-123/summaries', {
      headers: { 'x-ownership-token': 'token-xyz' },
    });

    const res = await controller.listSummaries(req, 'rec-123');
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data).toHaveLength(2);
    expect(mockService.listSummaryVersions).toHaveBeenCalledWith('rec-123', 'token-xyz');
  });

  it('handles activateSummary request and returns activated summary', async () => {
    mockService.activateSummaryVersion = vi.fn().mockResolvedValue({
      status: ResponseStatus.SUCCESS,
      code: ResponseCode.SUCCESS,
      message: 'Summary version activated',
      data: {
        id: 'summary-1',
        version: 1,
        template_category: 'GENERAL',
        is_active: true,
        created_at: new Date().toISOString(),
      },
      timestamp: new Date().toISOString(),
    });

    const req = new Request('http://localhost/api/recordings/rec-123/summaries/summary-1/activate', {
      method: 'PATCH',
      headers: { 'x-ownership-token': 'token-xyz' },
    });

    const res = await controller.activateSummary(req, 'rec-123', 'summary-1');
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.is_active).toBe(true);
    expect(mockService.activateSummaryVersion).toHaveBeenCalledWith('rec-123', 'summary-1', 'token-xyz');
  });

  it('handles updateSummary request and returns updated summary', async () => {
    mockService.updateSummaryVersion = vi.fn().mockResolvedValue({
      status: ResponseStatus.SUCCESS,
      code: ResponseCode.SUCCESS,
      message: 'Summary version updated',
      data: {
        id: 'summary-1',
        version: 1,
        template_category: 'MOM_SIMPLE',
        structured_data: { meeting_title: 'Edited Title' },
        markdown_content: '# Edited Title',
        is_active: true,
        created_at: new Date().toISOString(),
      },
      timestamp: new Date().toISOString(),
    });

    const req = new Request('http://localhost/api/recordings/rec-123/summaries/summary-1', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'x-ownership-token': 'token-xyz',
      },
      body: JSON.stringify({
        structured_data: { meeting_title: 'Edited Title' },
        markdown_content: '# Edited Title',
      }),
    });

    const res = await controller.updateSummary(req, 'rec-123', 'summary-1');
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.structured_data.meeting_title).toBe('Edited Title');
    expect(mockService.updateSummaryVersion).toHaveBeenCalledWith(
      'rec-123',
      'summary-1',
      {
        structured_data: { meeting_title: 'Edited Title' },
        markdown_content: '# Edited Title',
        ownership_token: 'token-xyz',
      },
      'token-xyz'
    );
  });

  describe('proxyUpload', () => {
    it('handles proxy upload and returns 200 with success status', async () => {
      const fetchSpy = vi.spyOn(global, 'fetch').mockResolvedValue(
        new Response('', { status: 200, statusText: 'OK' })
      );

      const req = new Request('http://localhost/api/recordings/proxy-upload', {
        method: 'POST',
        headers: {
          'x-upload-url': 'https://s3.bayuanugerah.my.id/youten-ai/recordings/rec-123/audio.mp4',
          'content-type': 'video/mp4',
        },
        body: 'sample-binary-payload',
      });

      const res = await controller.proxyUpload(req);
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.data.uploaded).toBe(true);
      expect(fetchSpy).toHaveBeenCalledWith(
        'https://s3.bayuanugerah.my.id/youten-ai/recordings/rec-123/audio.mp4',
        expect.objectContaining({
          method: 'PUT',
          headers: { 'Content-Type': 'video/mp4' },
        })
      );
      fetchSpy.mockRestore();
    });

    it('rejects proxy upload with missing target URL', async () => {
      const req = new Request('http://localhost/api/recordings/proxy-upload', {
        method: 'POST',
      });

      const res = await controller.proxyUpload(req);
      expect(res.status).toBe(400);
    });

    it('rejects proxy upload with invalid target URL protocol', async () => {
      const req = new Request('http://localhost/api/recordings/proxy-upload', {
        method: 'POST',
        headers: {
          'x-upload-url': 'ftp://s3.bayuanugerah.my.id/youten-ai/file.mp4',
        },
      });

      const res = await controller.proxyUpload(req);
      expect(res.status).toBe(400);
    });

    it('rejects proxy upload with disallowed target host', async () => {
      const req = new Request('http://localhost/api/recordings/proxy-upload', {
        method: 'POST',
        headers: {
          'x-upload-url': 'https://malicious-site.com/uploads/evil.mp4',
        },
      });

      const res = await controller.proxyUpload(req);
      expect(res.status).toBe(403);
    });

    it('rejects proxy upload when upstream storage returns non-2xx status', async () => {
      const fetchSpy = vi.spyOn(global, 'fetch').mockResolvedValue(
        new Response('Access Denied', { status: 403, statusText: 'Forbidden' })
      );

      const req = new Request('http://localhost/api/recordings/proxy-upload', {
        method: 'POST',
        headers: {
          'x-upload-url': 'https://s3.bayuanugerah.my.id/youten-ai/recordings/rec-123/audio.mp4',
        },
      });

      const res = await controller.proxyUpload(req);
      expect(res.status).toBe(502);
      fetchSpy.mockRestore();
    });
  });

  describe('keyframes', () => {
    const sampleKeyframe = {
      id: '33333333-3333-4333-8333-333333333333',
      recording_id: '11111111-1111-4111-8111-111111111111',
      timestamp_seconds: 12.5,
      timestamp_formatted: '00:12',
      s3_image_url: 'https://s3.example.com/keyframes/kf-1.jpg',
      cue_type: 'SLIDE_CHANGE',
      title: 'Architecture Overview',
      extracted_text: 'BFF -> Core API',
      visual_summary: 'System architecture diagram',
      metadata: { slide_number: 1 },
      confidence: 0.95,
      sequence_order: 1,
      created_at: new Date().toISOString(),
    };

    it('getKeyframes forwards ownership token from header or query and authorization header', async () => {
      mockService.getKeyframes = vi.fn().mockResolvedValue({
        status: ResponseStatus.SUCCESS,
        code: ResponseCode.SUCCESS,
        message: 'Keyframes retrieved',
        data: [sampleKeyframe],
        timestamp: new Date().toISOString(),
      });

      const req = new Request('http://localhost/api/recordings/rec-123/keyframes?token=tok-query', {
        method: 'GET',
        headers: {
          authorization: 'Bearer jwt-token-123',
        },
      });

      const res = await controller.getKeyframes(req, 'rec-123');
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.data).toHaveLength(1);
      expect(json.data[0].title).toBe('Architecture Overview');
      expect(mockService.getKeyframes).toHaveBeenCalledWith('rec-123', 'tok-query', 'Bearer jwt-token-123');
    });

    it('getKeyframes falls back to x-ownership-token header when query param is absent', async () => {
      mockService.getKeyframes = vi.fn().mockResolvedValue({
        status: ResponseStatus.SUCCESS,
        code: ResponseCode.SUCCESS,
        message: 'Keyframes retrieved',
        data: [],
        timestamp: new Date().toISOString(),
      });

      const req = new Request('http://localhost/api/recordings/rec-123/keyframes', {
        method: 'GET',
        headers: {
          'x-ownership-token': 'tok-header',
        },
      });

      const res = await controller.getKeyframes(req, 'rec-123');
      expect(res.status).toBe(200);
      expect(mockService.getKeyframes).toHaveBeenCalledWith('rec-123', 'tok-header', undefined);
    });

    it('getSharedKeyframes delegates share token to service', async () => {
      mockService.getSharedKeyframes = vi.fn().mockResolvedValue({
        status: ResponseStatus.SUCCESS,
        code: ResponseCode.SUCCESS,
        message: 'Shared keyframes retrieved',
        data: [sampleKeyframe],
        timestamp: new Date().toISOString(),
      });

      const req = new Request('http://localhost/api/recordings/shared/share-tok-1/keyframes', {
        method: 'GET',
      });

      const res = await controller.getSharedKeyframes(req, 'share-tok-1');
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.data).toHaveLength(1);
      expect(mockService.getSharedKeyframes).toHaveBeenCalledWith('share-tok-1');
    });
  });
});
