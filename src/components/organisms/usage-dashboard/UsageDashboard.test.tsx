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
    estimated_cost_usd: 0.3756,
    estimated_cost_idr: 6010,
    currency_rate_usd_to_idr: 16000,
  },
  daily_trend: [
    {
      date: '2026-10-05',
      prompt_tokens: 5000,
      completion_tokens: 1200,
      total_tokens: 6200,
      audio_seconds: 1800,
      requests: 3,
      estimated_cost_usd: 0.1815,
      estimated_cost_idr: 2904,
    },
    {
      date: '2026-10-06',
      prompt_tokens: 7000,
      completion_tokens: 1800,
      total_tokens: 8800,
      audio_seconds: 1920,
      requests: 5,
      estimated_cost_usd: 0.1941,
      estimated_cost_idr: 3106,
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
      estimated_cost_usd: 0.0036,
      estimated_cost_idr: 58,
    },
    {
      service_type: 'STT',
      model_name: 'whisper-1',
      prompt_tokens: 0,
      completion_tokens: 0,
      total_tokens: 0,
      audio_seconds: 3720,
      requests: 2,
      estimated_cost_usd: 0.372,
      estimated_cost_idr: 5952,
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
      estimated_cost_usd: 0.0012,
      estimated_cost_idr: 19,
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

  it('triggers refetch when switching date presets, applying custom dates, service filter, and pagination', async () => {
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

    // Switch to All Time preset (no start_date / end_date params)
    fireEvent.click(screen.getByTestId('preset-all-btn'));
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(3);
    });
    const allTimeUrl = fetchSpy.mock.calls[2][0] as string;
    expect(allTimeUrl).not.toContain('start_date=');
    expect(allTimeUrl).not.toContain('end_date=');

    // Switch to custom preset: does NOT refetch, initializes fallback 30-day draft dates
    fireEvent.click(screen.getByTestId('preset-custom-btn'));
    expect(fetchSpy).toHaveBeenCalledTimes(3);
    const startInput = screen.getByTestId('custom-start-date') as HTMLInputElement;
    const endInput = screen.getByTestId('custom-end-date') as HTMLInputElement;
    expect(startInput.value).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(endInput.value).toMatch(/^\d{4}-\d{2}-\d{2}$/);

    // Draft-only edits do NOT trigger refetch until Apply is clicked
    fireEvent.change(startInput, { target: { value: '2026-10-01' } });
    fireEvent.change(endInput, { target: { value: '2026-10-10' } });
    expect(fetchSpy).toHaveBeenCalledTimes(3);

    // Click Apply triggers fetch with custom dates
    fireEvent.click(screen.getByTestId('custom-apply-btn'));
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(4);
      expect(fetchSpy).toHaveBeenLastCalledWith(expect.stringContaining('start_date=2026-10-01'));
      expect(fetchSpy).toHaveBeenLastCalledWith(expect.stringContaining('end_date=2026-10-10'));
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

  it('validates custom date range and disables Apply when start > end or dates are missing', async () => {
    const fetchSpy = vi.spyOn(apiClient, 'apiFetch').mockResolvedValue({
      status: 'success',
      data: mockUsageData,
    });

    render(<UsageDashboard />);

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });

    fireEvent.click(screen.getByTestId('preset-custom-btn'));
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    const startInput = screen.getByTestId('custom-start-date');
    const endInput = screen.getByTestId('custom-end-date');
    const applyBtn = screen.getByTestId('custom-apply-btn');

    // Start > End shows validation error and disables Apply
    fireEvent.change(startInput, { target: { value: '2026-10-15' } });
    fireEvent.change(endInput, { target: { value: '2026-10-10' } });

    expect(screen.getByTestId('custom-date-error')).toHaveTextContent(
      'Start date must be before or equal to end date'
    );
    expect(applyBtn).toBeDisabled();
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    // Missing date disables Apply without showing range error
    fireEvent.change(endInput, { target: { value: '' } });
    expect(screen.queryByTestId('custom-date-error')).not.toBeInTheDocument();
    expect(applyBtn).toBeDisabled();

    // Valid range enables Apply and clears error
    fireEvent.change(endInput, { target: { value: '2026-10-20' } });
    expect(screen.queryByTestId('custom-date-error')).not.toBeInTheDocument();
    expect(applyBtn).not.toBeDisabled();

    fireEvent.click(applyBtn);
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(2);
      expect(fetchSpy).toHaveBeenLastCalledWith(expect.stringContaining('start_date=2026-10-15'));
      expect(fetchSpy).toHaveBeenLastCalledWith(expect.stringContaining('end_date=2026-10-20'));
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

  it('displays estimated costs in USD by default and switches to IDR when currency toggle is clicked', async () => {
    vi.spyOn(apiClient, 'apiFetch').mockResolvedValue({
      status: 'success',
      data: mockUsageData,
    });

    render(<UsageDashboard />);

    await waitFor(() => {
      expect(screen.getByTestId('kpi-estimated-cost-primary')).toHaveTextContent('$0.376');
    });

    expect(screen.getByTestId('kpi-estimated-cost-equivalent')).toHaveTextContent('≈ Rp 6.010');
    expect(screen.getByTestId('currency-usd-btn')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('currency-idr-btn')).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByTestId('usage-breakdown-section')).toHaveTextContent('$0.0036');
    expect(screen.getByTestId('usage-breakdown-section')).toHaveTextContent('$0.372');
    expect(screen.getByTestId('usage-activity-section')).toHaveTextContent('$0.0012');

    // Switch to IDR
    fireEvent.click(screen.getByTestId('currency-idr-btn'));

    expect(screen.getByTestId('currency-idr-btn')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('currency-usd-btn')).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByTestId('kpi-estimated-cost-primary')).toHaveTextContent('Rp 6.010');
    expect(screen.getByTestId('kpi-estimated-cost-equivalent')).toHaveTextContent('≈ $0.376');
    expect(screen.getByTestId('usage-breakdown-section')).toHaveTextContent('Rp 58');
    expect(screen.getByTestId('usage-breakdown-section')).toHaveTextContent('Rp 5.952');
    expect(screen.getByTestId('usage-activity-section')).toHaveTextContent('Rp 19');

    // Switch back to USD
    fireEvent.click(screen.getByTestId('currency-usd-btn'));
    expect(screen.getByTestId('kpi-estimated-cost-primary')).toHaveTextContent('$0.376');
  });

  it('displays current_page from backend pagination without rendering undefined', async () => {
    const backendPaginatedData: UserAIUsageStatsResponse = {
      ...mockUsageData,
      pagination: {
        current_page: 2,
        page_size: 20,
        total_items: 25,
        total_pages: 2,
      },
    };
    vi.spyOn(apiClient, 'apiFetch').mockResolvedValue({
      status: 'success',
      data: backendPaginatedData,
    });

    render(<UsageDashboard />);

    await waitFor(() => {
      expect(screen.getByText(/Page 2 of 2 \(25 entries\)/i)).toBeInTheDocument();
    });
  });
});
