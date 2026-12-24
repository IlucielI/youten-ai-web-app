import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useRecordingDetail } from './use-recording-detail';
import * as apiClient from '@/lib/api-client';
import * as exportLib from '@/lib/export-recording';
import { RecordingStatus } from '@/server/constants';
import type { VideoKeyframeDTO } from '@/server/dtos/recording.dto';

const mockReplace = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: mockReplace,
  }),
}));

const mockKeyframes: VideoKeyframeDTO[] = [
  {
    id: 'kf-1',
    recording_id: 'rec-1',
    timestamp_seconds: 42,
    timestamp_formatted: '00:42',
    s3_image_url: 'https://cdn.example.com/kf-1.jpg',
    cue_type: 'SLIDE',
    title: 'Architecture Overview',
    extracted_text: 'System Architecture',
    visual_summary: 'Slide showing core service architecture.',
    confidence: 0.96,
    sequence_order: 1,
    created_at: '2026-01-01T00:00:00Z',
  },
];

const mockRecordingPayload = {
  id: 'rec-1',
  title: 'Test Recording',
  status: RecordingStatus.COMPLETED,
  selected_template: 'GENERAL',
  duration_seconds: 120,
  created_at: '2026-01-01T00:00:00Z',
  segments: [],
  chapters: [],
  highlights: [],
  summaries: [],
};

describe('useRecordingDetail keyframes integration', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('fetches keyframes with x-ownership-token once completed recording loads', async () => {
    vi.spyOn(exportLib, 'getStoredGuestToken').mockReturnValue('guest-tok-123');
    const apiSpy = vi.spyOn(apiClient, 'apiFetch').mockImplementation(async (url: string) => {
      if (url === '/api/recordings/rec-1') {
        return { status: 'success', code: 'OK', message: 'ok', data: mockRecordingPayload };
      }
      if (url === '/api/recordings/rec-1/keyframes') {
        return { status: 'success', code: 'OK', message: 'ok', data: mockKeyframes };
      }
      return { status: 'success', code: 'OK', message: 'ok', data: [] };
    });

    const { result } = renderHook(() => useRecordingDetail('rec-1'));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
      expect(result.current.isKeyframesLoading).toBe(false);
      expect(result.current.keyframes).toHaveLength(1);
    });

    expect(result.current.keyframes[0].id).toBe('kf-1');
    expect(apiSpy).toHaveBeenCalledWith('/api/recordings/rec-1/keyframes', {
      headers: { 'x-ownership-token': 'guest-tok-123' },
    });
  });

  it('degrades gracefully to empty keyframes array when keyframes API fails', async () => {
    vi.spyOn(exportLib, 'getStoredGuestToken').mockReturnValue('');
    vi.spyOn(apiClient, 'apiFetch').mockImplementation(async (url: string) => {
      if (url === '/api/recordings/rec-1') {
        return { status: 'success', code: 'OK', message: 'ok', data: mockRecordingPayload };
      }
      if (url === '/api/recordings/rec-1/keyframes') {
        throw new Error('Keyframes service unavailable');
      }
      return { status: 'success', code: 'OK', message: 'ok', data: [] };
    });

    const { result } = renderHook(() => useRecordingDetail('rec-1'));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
      expect(result.current.isKeyframesLoading).toBe(false);
    });

    expect(result.current.keyframes).toEqual([]);
    expect(result.current.errorMessage).toBeNull();
  });

  it('redirects to /documents/[id] when loaded item has item_type DOCUMENT', async () => {
    vi.spyOn(apiClient, 'apiFetch').mockImplementation(async (url: string) => {
      if (url === '/api/recordings/doc-99') {
        return {
          status: 'success',
          code: 'OK',
          message: 'ok',
          data: {
            ...mockRecordingPayload,
            id: 'doc-99',
            item_type: 'DOCUMENT',
          },
        };
      }
      return { status: 'success', code: 'OK', message: 'ok', data: [] };
    });

    renderHook(() => useRecordingDetail('doc-99'));

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/documents/doc-99');
    });
  });
});
