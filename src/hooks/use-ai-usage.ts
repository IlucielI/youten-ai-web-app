import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { apiFetch, ApiClientError } from '@/lib/api-client';
import { ApiResponse, UserAIUsageStatsResponse } from '@/server/dtos';
import { useWorkspaceStore } from '@/stores/workspace.store';

export type UsageDatePreset = '7d' | '30d' | 'all' | 'custom';

function formatDateInput(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function getPresetDates(preset: '7d' | '30d'): { startDate: string; endDate: string } {
  const end = new Date();
  const start = new Date();
  const days = preset === '7d' ? 6 : 29;
  start.setDate(end.getDate() - days);
  return {
    startDate: formatDateInput(start),
    endDate: formatDateInput(end),
  };
}

export interface UseAIUsageOptions {
  initialPreset?: UsageDatePreset;
  limit?: number;
}

export function useAIUsage(options: UseAIUsageOptions = {}) {
  const { initialPreset = '7d', limit = 10 } = options;

  const activeWorkspace = useWorkspaceStore((s) => s.activeWorkspace);
  const workspaceId = activeWorkspace?.id;

  const initialDates = useMemo(
    () =>
      initialPreset === 'all'
        ? { startDate: '', endDate: '' }
        : getPresetDates(initialPreset === '30d' ? '30d' : '7d'),
    [initialPreset]
  );

  const [datePreset, setDatePreset] = useState<UsageDatePreset>(initialPreset);
  const [startDate, setStartDate] = useState<string>(initialDates.startDate);
  const [endDate, setEndDate] = useState<string>(initialDates.endDate);
  const [serviceType, setServiceType] = useState<string>('');
  const [page, setPage] = useState<number>(1);

  const [data, setData] = useState<UserAIUsageStatsResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef<number>(0);

  const selectPreset = useCallback((preset: UsageDatePreset) => {
    setDatePreset(preset);
    if (preset === 'custom') {
      return;
    }
    setPage(1);
    if (preset === 'all') {
      setStartDate('');
      setEndDate('');
      return;
    }
    const range = getPresetDates(preset);
    setStartDate(range.startDate);
    setEndDate(range.endDate);
  }, []);

  const updateCustomRange = useCallback((nextStart: string, nextEnd: string) => {
    setDatePreset('custom');
    setStartDate(nextStart);
    setEndDate(nextEnd);
    setPage(1);
  }, []);

  const updateServiceType = useCallback((nextService: string) => {
    setServiceType(nextService);
    setPage(1);
  }, []);

  const fetchUsage = useCallback(async () => {
    const currentRequestId = ++requestIdRef.current;
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      if (startDate) params.set('start_date', startDate);
      if (endDate) params.set('end_date', endDate);
      if (serviceType) params.set('service_type', serviceType);
      if (workspaceId) params.set('workspace_id', workspaceId);
      params.set('page', String(page));
      params.set('limit', String(limit));

      const res = await apiFetch<ApiResponse<UserAIUsageStatsResponse>>(
        `/api/usage/ai?${params.toString()}`
      );
      if (currentRequestId !== requestIdRef.current) return;
      setData(res.data ?? null);
    } catch (err) {
      if (currentRequestId !== requestIdRef.current) return;
      const message =
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Failed to load AI usage statistics';
      setError(message);
    } finally {
      if (currentRequestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [startDate, endDate, serviceType, workspaceId, page, limit]);

  useEffect(() => {
    fetchUsage();
  }, [fetchUsage]);

  return {
    data,
    loading,
    error,
    datePreset,
    startDate,
    endDate,
    serviceType,
    page,
    limit,
    workspaceId,
    activeWorkspace,
    setPage,
    selectPreset,
    updateCustomRange,
    updateServiceType,
    refresh: fetchUsage,
  };
}
