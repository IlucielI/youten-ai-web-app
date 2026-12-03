import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useSharedRecording } from './use-shared-recording';
import * as apiClient from '@/lib/api-client';
import type { VideoKeyframeDTO } from '@/server/dtos/recording.dto';

const mockKeyframes: VideoKeyframeDTO[] = [
  {
    id: 'kf-shared-1',
    recording_id: 'rec-shared-1',
    timestamp_seconds: 95,
    timestamp_formatted: '01:35',
    s3_image_url: 'https://cdn.example.com/kf-shared-1.jpg',
    cue_type: 'SCREEN_SHARE',
    title: 'Shared Demo Screen',
    extracted_text: 'Dashboard Metrics',
    visual_summary: 'Presenter shares live analytics dashboard.',
    confidence: 0.91,
    sequence_order: 1,
    created_at: '2026-01-01T00:00:00Z',
  },
];

const mockSharedRecording = {
  id: 'rec-shared-1',
  title: 'Shared Team Sync',
  selected_template: 'MOM',
  duration_seconds: 300,
  created_at: '2026-01-01T00:00:00Z',
  segments: [],
  chapters: [],
  highlights: [],
};

describe('useSharedRecording keyframes integration', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('fetches keyframes from shared keyframes endpoint', async () => {
    const apiSpy = vi.spyOn(apiClient, 'apiFetch').mockImplementation(async (url: string) => {
      if (url === '/api/recordings/shared/tok-abc') {
        return { status: 'success', code: 'OK', message: 'ok', data: mockSharedRecording };
      }
      if (url === '/api/recordings/shared/tok-abc/keyframes') {
        return { status: 'success', code: 'OK', message: 'ok', data: mockKeyframes };
      }
      return { status: 'success', code: 'OK', message: 'ok', data: [] };
    });

    const { result } = renderHook(() => useSharedRecording({ token: 'tok-abc' }));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
      expect(result.current.isKeyframesLoading).toBe(false);
      expect(result.current.keyframes).toHaveLength(1);
    });

    expect(result.current.keyframes[0].id).toBe('kf-shared-1');
    expect(apiSpy).toHaveBeenCalledWith('/api/recordings/shared/tok-abc/keyframes');
  });

  it('degrades gracefully to empty keyframes array when shared keyframes fetch fails', async () => {
    vi.spyOn(apiClient, 'apiFetch').mockImplementation(async (url: string) => {
      if (url === '/api/recordings/shared/tok-abc') {
        return { status: 'success', code: 'OK', message: 'ok', data: mockSharedRecording };
      }
      if (url === '/api/recordings/shared/tok-abc/keyframes') {
        throw new Error('Not found');
      }
      return { status: 'success', code: 'OK', message: 'ok', data: [] };
    });

    const { result } = renderHook(() => useSharedRecording({ token: 'tok-abc' }));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
      expect(result.current.isKeyframesLoading).toBe(false);
    });

    expect(result.current.keyframes).toEqual([]);
    expect(result.current.errorMessage).toBeNull();
  });
});
