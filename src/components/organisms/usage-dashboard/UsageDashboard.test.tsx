import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { UsageDashboard } from './UsageDashboard';
import * as apiClient from '@/lib/api-client';
import { useLocaleStore } from '@/stores/locale.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { UserAIUsageStatsResponse } from '@/server/dtos';

const mockUsageData: UserAIUsageStatsResponse = {
  summary: {
    total_prompt_tokens: 12000,
    total_completion_tokens: 3000,
    total_tokens: 15000,
    total_audio_seconds: 3720,
    total_requests: 8,
  },
  daily_trend: [
    {
      date: '2026-10-05',
      prompt_tokens: 5000,
      completion_tokens: 1200,
      total_tokens: 6200,
      audio_seconds: 1800,
      requests: 3,
    },
    {
      date: '2026-10-06',
      prompt_tokens: 7000,
      completion_tokens: 1800,
      total_tokens: 8800,
      audio_seconds: 1920,
      requests: 5,
    },
  ],
  breakdown: [
    {
      service_type: 'SUMMARIZATION',
      model_name: 'gpt-4o-mini',
      prompt_tokens: 12000,
      completion_tokens: 3000,
      total_tokens: 15000,
      audio_seconds: 0,
      requests: 6,
    },
    {
      service_type: 'STT',
      model_name: 'whisper-1',
      prompt_tokens: 0,
      completion_tokens: 0,
      total_tokens: 0,
      audio_seconds: 3720,
      requests: 2,
    },
  ],
  items: [
    {
      id: 'log-1',
      recording_id: 'rec-42',
      recording_title: 'Architecture Review',
      service_type: 'SUMMARIZATION',
      provider: 'openai',
      model_name: 'gpt-4o-mini',
      prompt_tokens: 4000,
      completion_tokens: 1000,
      total_tokens: 5000,
      audio_seconds: 0,
      latency_ms: 1120,
      created_at: '2026-10-06T10:00:00Z',
    },
  ],
  pagination: {
    page: 1,
    limit: 10,
    total_items: 1,
    total_pages: 2,
  },
};

describe('UsageDashboard', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useLocaleStore.setState({ locale: 'en' });
    useWorkspaceStore.setState({ activeWorkspace: null });
  });

  it('renders KPI cards, trend chart, breakdown, and activity log links', async () => {
    vi.spyOn(apiClient, 'apiFetch').mockResolvedValue({
      status: 'success',
      data: mockUsageData,
    });

    render(<UsageDashboard />);

    await waitFor(() => {
      expect(screen.getByTestId('kpi-total-tokens')).toHaveTextContent('15,000');
    });

    expect(screen.getByTestId('kpi-prompt-completion')).toHaveTextContent('12,000');
    expect(screen.getByTestId('kpi-prompt-completion')).toHaveTextContent('3,000');
    expect(screen.getByTestId('kpi-audio-duration')).toHaveTextContent('1h 2m');
    expect(screen.getByTestId('kpi-total-requests')).toHaveTextContent('8');

    expect(screen.getByTestId('usage-trend-chart')).toBeInTheDocument();
    expect(screen.getByTestId('usage-breakdown-section')).toHaveTextContent('gpt-4o-mini');
    expect(screen.getByTestId('usage-breakdown-section')).toHaveTextContent('whisper-1');

    const recordingLink = screen.getByRole('link', { name: /Architecture Review/i });
    expect(recordingLink).toHaveAttribute('href', '/recordings/rec-42');

    const backLink = screen.getByTestId('back-to-dashboard-link');
    expect(backLink).toHaveAttribute('href', '/dashboard');
  });

  it('triggers refetch when switching date presets, custom dates, service filter, and pagination', async () => {
    const fetchSpy = vi.spyOn(apiClient, 'apiFetch').mockResolvedValue({
      status: 'success',
      data: mockUsageData,
    });

    render(<UsageDashboard />);

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });

    // Switch to 30d preset
    fireEvent.click(screen.getByTestId('preset-30d-btn'));
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(2);
    });

    // Switch to custom preset and verify date inputs appear
    fireEvent.click(screen.getByTestId('preset-custom-btn'));
    const startInput = screen.getByTestId('custom-start-date');
    fireEvent.change(startInput, { target: { value: '2026-10-01' } });
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenLastCalledWith(expect.stringContaining('start_date=2026-10-01'));
    });

    // Filter by service_type
    fireEvent.change(screen.getByTestId('service-type-select'), { target: { value: 'STT' } });
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenLastCalledWith(expect.stringContaining('service_type=STT'));
    });

    // Next page
    fireEvent.click(screen.getByTestId('usage-next-page'));
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenLastCalledWith(expect.stringContaining('page=2'));
    });
  });

  it('renders error state and retries when fetch fails', async () => {
    const fetchSpy = vi
      .spyOn(apiClient, 'apiFetch')
      .mockRejectedValueOnce(new Error('Network unavailable'))
      .mockResolvedValueOnce({ status: 'success', data: mockUsageData });

    render(<UsageDashboard />);

    await waitFor(() => {
      expect(screen.getByTestId('usage-error-state')).toBeInTheDocument();
    });
    expect(screen.getByText('Network unavailable')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Try Again' }));
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(2);
      expect(screen.getByTestId('kpi-total-tokens')).toHaveTextContent('15,000');
    });
  });
});
