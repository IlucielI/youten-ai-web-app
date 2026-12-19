'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Calendar,
  RefreshCw,
  Settings,
  ExternalLink,
  Users,
  Video,
  Clock,
  AlertCircle,
  CheckCircle2,
  Link2,
  X,
  ChevronLeft,
  ChevronRight,
  FileText,
  Mic,
  Search,
  Unlink,
} from 'lucide-react';
import { Navbar } from '@/components/organisms/navbar';
import { Footer } from '@/components/organisms/footer';
import { Button } from '@/components/atoms/button';
import { Badge } from '@/components/atoms/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/atoms/card';
import { Skeleton } from '@/components/atoms/skeleton';
import { Switch } from '@/components/atoms/switch';
import { Label } from '@/components/atoms/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/atoms/dialog';
import { useAuthStore } from '@/stores/auth.store';
import { useCalendarStore } from '@/stores/calendar.store';
import { useMeetingBotStore } from '@/stores/meeting-bot.store';
import { useTranslation } from '@/locales';
import { apiFetch } from '@/lib/api-client';
import type { CalendarEventDTO, CalendarEventRecordingDTO } from '@/server/dtos/calendar.dto';
import type { MeetingBotCapabilities } from '@/server/dtos/meeting-bot.dto';
import type { RecordingListItemDTO, RecordingListResponse } from '@/server/dtos/recording.dto';
import type { ApiResponse } from '@/server/dtos/response.dto';
import { toast } from 'sonner';

type CalendarViewMode = 'week' | 'month';

const HOUR_HEIGHT_PX = 48;
const WORKING_HOUR_START = 8;
const WORKING_HOUR_END = 17;
const HOURS = Array.from({ length: 24 }, (_, idx) => idx);

function isWorkingHour(hour: number): boolean {
  return hour >= WORKING_HOUR_START && hour < WORKING_HOUR_END;
}

const PLATFORM_CAPABILITY_MAP: Partial<
  Record<CalendarEventDTO['meeting_platform'], keyof MeetingBotCapabilities>
> = {
  google_meet: 'google_meet',
  zoom: 'zoom',
  ms_teams: 'ms_teams',
  discord: 'discord',
};

const PLATFORM_BADGE_CLASSES: Record<CalendarEventDTO['meeting_platform'], string> = {
  google_meet: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  zoom: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
  ms_teams: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20',
  discord: 'bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20',
  none: 'bg-muted text-muted-foreground border-border',
};

const PLATFORM_EVENT_BLOCK_CLASSES: Record<CalendarEventDTO['meeting_platform'], string> = {
  google_meet:
    'border-l-emerald-500 bg-emerald-500/10 hover:bg-emerald-500/15 text-emerald-950 dark:text-emerald-100',
  zoom: 'border-l-blue-500 bg-blue-500/10 hover:bg-blue-500/15 text-blue-950 dark:text-blue-100',
  ms_teams:
    'border-l-indigo-500 bg-indigo-500/10 hover:bg-indigo-500/15 text-indigo-950 dark:text-indigo-100',
  discord:
    'border-l-violet-500 bg-violet-500/10 hover:bg-violet-500/15 text-violet-950 dark:text-violet-100',
  none: 'border-l-primary bg-primary/10 hover:bg-primary/15 text-foreground',
};

function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getWeekDays(anchorDate: Date): Date[] {
  const start = new Date(anchorDate);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - start.getDay());

  return Array.from({ length: 7 }, (_, idx) => {
    const d = new Date(start);
    d.setDate(start.getDate() + idx);
    return d;
  });
}

function getMonthGridDays(anchorDate: Date): Date[] {
  const firstOfMonth = new Date(anchorDate.getFullYear(), anchorDate.getMonth(), 1);
  const gridStart = new Date(firstOfMonth);
  gridStart.setDate(firstOfMonth.getDate() - firstOfMonth.getDay());
  gridStart.setHours(0, 0, 0, 0);

  const lastOfMonth = new Date(anchorDate.getFullYear(), anchorDate.getMonth() + 1, 0);
  const gridEnd = new Date(lastOfMonth);
  gridEnd.setDate(lastOfMonth.getDate() + (6 - lastOfMonth.getDay()));
  gridEnd.setHours(23, 59, 59, 999);

  const days: Date[] = [];
  const cursor = new Date(gridStart);
  while (cursor <= gridEnd) {
    days.push(new Date(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return days;
}

function getVisibleRange(anchorDate: Date, viewMode: CalendarViewMode): { start: Date; end: Date } {
  if (viewMode === 'month') {
    const days = getMonthGridDays(anchorDate);
    const start = new Date(days[0]);
    start.setHours(0, 0, 0, 0);
    const end = new Date(days[days.length - 1]);
    end.setHours(23, 59, 59, 999);
    return { start, end };
  }

  const days = getWeekDays(anchorDate);
  const start = new Date(days[0]);
  start.setHours(0, 0, 0, 0);
  const end = new Date(days[6]);
  end.setHours(23, 59, 59, 999);
  return { start, end };
}

function formatRangeLabel(anchorDate: Date, viewMode: CalendarViewMode, locale: string): string {
  const localeTag = locale === 'id' ? 'id-ID' : 'en-US';
  if (viewMode === 'month') {
    return anchorDate.toLocaleDateString(localeTag, { month: 'long', year: 'numeric' });
  }

  const days = getWeekDays(anchorDate);
  const first = days[0];
  const last = days[6];
  const sameYear = first.getFullYear() === last.getFullYear();
  const sameMonth = sameYear && first.getMonth() === last.getMonth();

  if (sameMonth) {
    const monthYear = last.toLocaleDateString(localeTag, { month: 'short', year: 'numeric' });
    return `${first.getDate()} – ${last.getDate()} ${monthYear}`;
  }

  const startStr = first.toLocaleDateString(localeTag, {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
  const endStr = last.toLocaleDateString(localeTag, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  return `${startStr} – ${endStr}`;
}

function formatMeetingTimeRange(startIso: string, endIso: string, locale: string): string {
  const start = new Date(startIso);
  const end = new Date(endIso);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return '';
  }

  const localeTag = locale === 'id' ? 'id-ID' : 'en-US';
  const datePart = start.toLocaleDateString(localeTag, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  const startTime = start.toLocaleTimeString(localeTag, {
    hour: '2-digit',
    minute: '2-digit',
  });
  const endTime = end.toLocaleTimeString(localeTag, {
    hour: '2-digit',
    minute: '2-digit',
  });

  return `${datePart} · ${startTime} - ${endTime}`;
}

function formatShortTime(iso: string, locale: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const localeTag = locale === 'id' ? 'id-ID' : 'en-US';
  return date.toLocaleTimeString(localeTag, { hour: '2-digit', minute: '2-digit' });
}

function getAutoRecordCapabilityStatus(
  platform: CalendarEventDTO['meeting_platform'],
  capabilities: MeetingBotCapabilities | null
): { isAvailable: boolean; isComingSoon: boolean } {
  const capabilityKey = PLATFORM_CAPABILITY_MAP[platform];
  if (!capabilityKey || !capabilities) {
    return { isAvailable: false, isComingSoon: true };
  }
  const status = capabilities[capabilityKey];
  return {
    isAvailable: status === 'available',
    isComingSoon: status !== 'available',
  };
}

function getLinkedRecordings(
  event: CalendarEventDTO,
  fallbackTitle: string
): CalendarEventRecordingDTO[] {
  if (event.recordings && event.recordings.length > 0) {
    return event.recordings;
  }
  if (event.recording_id) {
    return [
      {
        id: event.recording_id,
        title: event.recording_title || fallbackTitle,
      },
    ];
  }
  return [];
}

function formatRecordingDuration(seconds?: number): string | null {
  if (typeof seconds !== 'number' || seconds <= 0) return null;
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}

interface PositionedEvent {
  event: CalendarEventDTO;
  topPx: number;
  heightPx: number;
  columnIndex: number;
  totalColumns: number;
}

function layoutDayEvents(dayEvents: CalendarEventDTO[], dayDate: Date): PositionedEvent[] {
  const dayKey = toLocalDateKey(dayDate);
  const parsed = dayEvents
    .map((event) => {
      const start = new Date(event.start_time);
      const end = new Date(event.end_time);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;

      const startMin = toLocalDateKey(start) === dayKey ? start.getHours() * 60 + start.getMinutes() : 0;
      const rawEndMin =
        toLocalDateKey(end) === dayKey ? end.getHours() * 60 + end.getMinutes() : 24 * 60;
      const endMin = Math.max(startMin + 30, rawEndMin);
      return { event, startMin, endMin };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort((a, b) => a.startMin - b.startMin || a.endMin - b.endMin);

  const columnsEnd: number[] = [];
  const placed = parsed.map((item) => {
    let colIdx = columnsEnd.findIndex((endMin) => endMin <= item.startMin);
    if (colIdx === -1) {
      colIdx = columnsEnd.length;
      columnsEnd.push(item.endMin);
    } else {
      columnsEnd[colIdx] = item.endMin;
    }
    return { ...item, columnIndex: colIdx };
  });

  const totalColumns = Math.max(1, columnsEnd.length);
  return placed.map((item) => ({
    event: item.event,
    topPx: (item.startMin / 60) * HOUR_HEIGHT_PX,
    heightPx: Math.max(24, ((item.endMin - item.startMin) / 60) * HOUR_HEIGHT_PX),
    columnIndex: item.columnIndex,
    totalColumns,
  }));
}

export const DashboardCalendarTemplate: React.FC = () => {
  const router = useRouter();
  const { t, locale } = useTranslation();

  const { user, isInitialized, isLoading: authLoading, fetchUser, logout } = useAuthStore();
  const {
    connection,
    events,
    isLoadingStatus,
    isLoadingEvents,
    isSyncing,
    error,
    fetchStatus,
    fetchEvents,
    syncNow,
    toggleAutoRecord,
    addEventRecording,
    removeEventRecording,
    clearError,
  } = useCalendarStore();
  const { capabilities, fetchCapabilities } = useMeetingBotStore();

  const [viewMode, setViewMode] = useState<CalendarViewMode>('week');
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [recordings, setRecordings] = useState<RecordingListItemDTO[]>([]);
  const [isLoadingRecordings, setIsLoadingRecordings] = useState(false);
  const [hasLoadedRecordings, setHasLoadedRecordings] = useState(false);
  const [selectedRecordingId, setSelectedRecordingId] = useState('');
  const [recordingSearch, setRecordingSearch] = useState('');
  const [isAddingRecording, setIsAddingRecording] = useState(false);
  const [unlinkingRecordingId, setUnlinkingRecordingId] = useState<string | null>(null);
  const weekScrollRef = useRef<HTMLDivElement | null>(null);
  const scrolledNodeRef = useRef<HTMLDivElement | null>(null);

  const setWeekScrollNode = useCallback((node: HTMLDivElement | null) => {
    weekScrollRef.current = node;
    if (!node) {
      scrolledNodeRef.current = null;
      return;
    }
    if (scrolledNodeRef.current === node) {
      return;
    }
    const targetScrollTop = WORKING_HOUR_START * HOUR_HEIGHT_PX;
    node.scrollTop = targetScrollTop;
    scrolledNodeRef.current = node;
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => {
        if (weekScrollRef.current === node) {
          node.scrollTop = targetScrollTop;
        }
      });
    }
  }, []);

  useEffect(() => {
    if (!isInitialized) {
      void fetchUser();
    }
  }, [isInitialized, fetchUser]);

  useEffect(() => {
    if (isInitialized && !authLoading && !user) {
      router.replace('/login?redirect=/dashboard/calendar');
    }
  }, [isInitialized, authLoading, user, router]);

  useEffect(() => {
    if (!user) return;
    void fetchStatus();
    if (capabilities === null) {
      void fetchCapabilities();
    }
  }, [user, fetchStatus, capabilities, fetchCapabilities]);

  const visibleRange = useMemo(() => getVisibleRange(currentDate, viewMode), [currentDate, viewMode]);
  const rangeStartIso = visibleRange.start.toISOString();
  const rangeEndIso = visibleRange.end.toISOString();

  useEffect(() => {
    if (!user || !connection?.connected) return;
    void fetchEvents({
      start_date: rangeStartIso,
      end_date: rangeEndIso,
      limit: 100,
    });
  }, [user, connection?.connected, rangeStartIso, rangeEndIso, fetchEvents]);

  const eventsByDay = useMemo(() => {
    const map = new Map<string, CalendarEventDTO[]>();
    for (const evt of events) {
      const start = new Date(evt.start_time);
      if (Number.isNaN(start.getTime())) continue;
      const key = toLocalDateKey(start);
      const list = map.get(key) ?? [];
      list.push(evt);
      map.set(key, list);
    }
    return map;
  }, [events]);

  const selectedEvent = useMemo(
    () => events.find((evt) => evt.id === selectedEventId) ?? null,
    [events, selectedEventId]
  );

  useEffect(() => {
    setSelectedRecordingId('');
    setRecordingSearch('');
  }, [selectedEventId]);

  useEffect(() => {
    if (!selectedEvent || hasLoadedRecordings) return;

    let cancelled = false;
    const loadRecordings = async () => {
      setIsLoadingRecordings(true);
      try {
        const res = await apiFetch<ApiResponse<RecordingListResponse>>('/api/recordings?limit=50');
        if (!cancelled) {
          setRecordings(res.data?.items ?? []);
          setHasLoadedRecordings(true);
        }
      } catch {
        if (!cancelled) {
          setRecordings([]);
        }
      } finally {
        if (!cancelled) {
          setIsLoadingRecordings(false);
        }
      }
    };

    void loadRecordings();
    return () => {
      cancelled = true;
    };
  }, [selectedEvent, hasLoadedRecordings]);

  const selectedLinkedRecordings = useMemo(
    () =>
      selectedEvent
        ? getLinkedRecordings(selectedEvent, t('calendar.modal.linkedRecordingFallback'))
        : [],
    [selectedEvent, t]
  );

  const filteredRecordings = useMemo(() => {
    const alreadyLinkedIds = new Set(selectedLinkedRecordings.map((rec) => rec.id));
    const query = recordingSearch.trim().toLowerCase();
    return recordings.filter((rec) => {
      if (alreadyLinkedIds.has(rec.id)) return false;
      if (!query) return true;
      return (
        rec.title.toLowerCase().includes(query) ||
        rec.original_filename.toLowerCase().includes(query)
      );
    });
  }, [recordings, selectedLinkedRecordings, recordingSearch]);

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
  };

  const handleSyncNow = async () => {
    try {
      await syncNow({
        start_date: rangeStartIso,
        end_date: rangeEndIso,
        limit: 100,
      });
      toast.success(t('calendar.toast.syncSuccess'));
    } catch {
      toast.error(t('calendar.toast.syncError'));
    }
  };

  const handleAddRecording = async () => {
    if (!selectedEvent || !selectedRecordingId) return;
    const target = recordings.find((rec) => rec.id === selectedRecordingId);
    setIsAddingRecording(true);
    try {
      const ok = await addEventRecording(selectedEvent.id, {
        id: selectedRecordingId,
        title:
          target?.title ||
          target?.original_filename ||
          t('calendar.modal.linkedRecordingFallback'),
        status: target?.status,
        duration_seconds: target?.duration_seconds,
        created_at: target?.created_at,
      });
      if (ok) {
        toast.success(t('calendar.toast.linkSuccess'));
        setSelectedRecordingId('');
        setRecordingSearch('');
      } else {
        toast.error(t('calendar.toast.linkError'));
      }
    } finally {
      setIsAddingRecording(false);
    }
  };

  const handleUnlinkRecording = async (recordingId: string) => {
    if (!selectedEvent) return;
    setUnlinkingRecordingId(recordingId);
    try {
      const ok = await removeEventRecording(selectedEvent.id, recordingId);
      if (ok) {
        toast.success(t('calendar.toast.unlinkSuccess'));
      } else {
        toast.error(t('calendar.toast.unlinkError'));
      }
    } finally {
      setUnlinkingRecordingId(null);
    }
  };

  const handleToggleAutoRecord = async (eventId: string, enabled: boolean) => {
    try {
      await toggleAutoRecord(eventId, enabled);
      toast.success(
        enabled ? t('calendar.toast.autoRecordEnabled') : t('calendar.toast.autoRecordDisabled')
      );
    } catch {
      toast.error(t('calendar.toast.autoRecordError'));
    }
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  const handleNavigate = (direction: -1 | 1) => {
    setCurrentDate((prev) => {
      if (viewMode === 'month') {
        return new Date(prev.getFullYear(), prev.getMonth() + direction, 1);
      }
      const next = new Date(prev);
      next.setDate(prev.getDate() + direction * 7);
      return next;
    });
  };

  const isConnected = Boolean(connection?.connected);
  const isInitialLoading =
    (isLoadingStatus && connection === null) ||
    (isConnected && isLoadingEvents && events.length === 0);

  useEffect(() => {
    if (viewMode !== 'week' || !isConnected) {
      scrolledNodeRef.current = null;
      return;
    }
    const node = weekScrollRef.current;
    if (
      !isInitialized ||
      authLoading ||
      !user ||
      isInitialLoading ||
      !node ||
      scrolledNodeRef.current === node
    ) {
      return;
    }
    node.scrollTop = WORKING_HOUR_START * HOUR_HEIGHT_PX;
    scrolledNodeRef.current = node;
  }, [viewMode, isInitialLoading, isConnected, isInitialized, authLoading, user]);

  if (!isInitialized || authLoading || !user) {
    return (
      <div
        data-testid="calendar-auth-loading"
        className="min-h-screen bg-background text-foreground flex items-center justify-center p-6"
      >
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-medium text-muted-foreground">
            {t('calendar.loading.verifyingSession')}
          </p>
        </div>
      </div>
    );
  }

  const todayKey = toLocalDateKey(new Date());
  const weekDays = getWeekDays(currentDate);
  const monthDays = getMonthGridDays(currentDate);
  const localeTag = locale === 'id' ? 'id-ID' : 'en-US';
  const rangeLabel = formatRangeLabel(currentDate, viewMode, locale);

  return (
    <div
      data-testid="dashboard-calendar-page"
      className="min-h-screen bg-background text-foreground font-sans flex flex-col"
    >
      <Navbar
        user={{ name: user.full_name || user.email, email: user.email }}
        onLogout={handleLogout}
        currentPath="/dashboard/calendar"
      />

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 flex-1">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/80 pb-6">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold mb-2 border border-primary/20">
              <Calendar className="w-3.5 h-3.5" />
              <span>{t('calendar.header.badge')}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
              {t('calendar.header.title')}
            </h1>
            <p className="text-sm text-muted-foreground mt-1">{t('calendar.header.subtitle')}</p>
          </div>

          {isConnected && (
            <div className="flex flex-wrap items-center gap-2.5">
              {connection?.google_email && (
                <Badge
                  variant="outline"
                  data-testid="calendar-connected-email"
                  className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 px-3 py-1.5 text-xs font-medium gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{connection.google_email}</span>
                </Badge>
              )}

              <Button
                variant="outline"
                size="sm"
                onClick={handleSyncNow}
                disabled={isSyncing}
                data-testid="calendar-sync-btn"
                className="gap-1.5 text-xs font-semibold"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>{isSyncing ? t('calendar.header.syncing') : t('calendar.header.syncNow')}</span>
              </Button>

              <Button variant="ghost" size="sm" asChild className="gap-1.5 text-xs">
                <Link href="/settings?tab=integrations" data-testid="calendar-settings-link">
                  <Settings className="w-3.5 h-3.5" />
                  <span>{t('calendar.header.manageSettings')}</span>
                </Link>
              </Button>
            </div>
          )}
        </div>

        {/* Error Banner */}
        {error && (
          <div
            role="alert"
            data-testid="calendar-error-banner"
            className="flex items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={clearError}
              aria-label="Dismiss error"
              className="p-1 rounded-md hover:bg-destructive/15 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Loading Skeleton */}
        {isInitialLoading && (
          <div data-testid="calendar-loading-skeleton" className="space-y-4">
            {[1, 2, 3].map((item) => (
              <Card key={item} className="border-border">
                <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-2.5 flex-1">
                    <Skeleton className="h-5 w-2/3" />
                    <Skeleton className="h-4 w-1/2" />
                    <div className="flex gap-2">
                      <Skeleton className="h-5 w-24 rounded-full" />
                      <Skeleton className="h-5 w-20 rounded-full" />
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-9 w-28 rounded-lg" />
                    <Skeleton className="h-6 w-12 rounded-full" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Not Connected Empty State */}
        {!isInitialLoading && !isConnected && (
          <Card data-testid="calendar-not-connected" className="border-dashed border-border bg-card/60">
            <CardHeader className="text-center items-center pb-3">
              <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mb-2">
                <Link2 className="w-6 h-6" />
              </div>
              <CardTitle className="text-lg font-bold">{t('calendar.notConnected.title')}</CardTitle>
              <CardDescription className="max-w-md text-sm">
                {t('calendar.notConnected.description')}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex justify-center pb-8">
              <Button asChild size="default" className="gap-2 font-semibold">
                <Link href="/settings?tab=integrations" data-testid="calendar-connect-cta">
                  <Calendar className="w-4 h-4" />
                  <span>{t('calendar.notConnected.cta')}</span>
                </Link>
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Connected Google Calendar-style View */}
        {!isInitialLoading && isConnected && (
          <div className="space-y-4">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3">
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleToday}
                  data-testid="calendar-today-btn"
                  className="text-xs font-semibold"
                >
                  {t('calendar.toolbar.today')}
                </Button>

                <div className="flex items-center">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleNavigate(-1)}
                    aria-label={t('calendar.toolbar.previous')}
                    data-testid="calendar-prev-btn"
                    className="h-8 w-8"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleNavigate(1)}
                    aria-label={t('calendar.toolbar.next')}
                    data-testid="calendar-next-btn"
                    className="h-8 w-8"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>

                <h2
                  data-testid="calendar-range-label"
                  className="text-sm sm:text-base font-bold text-foreground ml-1"
                >
                  {rangeLabel}
                </h2>
              </div>

              <div className="inline-flex items-center rounded-lg border border-border bg-muted/40 p-0.5">
                <Button
                  type="button"
                  variant={viewMode === 'week' ? 'secondary' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('week')}
                  data-testid="view-week-btn"
                  className="h-7 px-3 text-xs font-semibold"
                >
                  {t('calendar.toolbar.week')}
                </Button>
                <Button
                  type="button"
                  variant={viewMode === 'month' ? 'secondary' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('month')}
                  data-testid="view-month-btn"
                  className="h-7 px-3 text-xs font-semibold"
                >
                  {t('calendar.toolbar.month')}
                </Button>
              </div>
            </div>

            {/* Week Time-Grid View */}
            {viewMode === 'week' && (
              <div
                data-testid="calendar-week-grid"
                className="rounded-xl border border-border bg-card overflow-hidden"
              >
                <div className="overflow-x-auto">
                  <div className="min-w-[760px]">
                    {/* Day Headers */}
                    <div className="grid grid-cols-[56px_repeat(7,minmax(0,1fr))] border-b border-border bg-muted/20">
                      <div className="border-r border-border/60" />
                      {weekDays.map((day) => {
                        const dayKey = toLocalDateKey(day);
                        const isToday = dayKey === todayKey;
                        const weekday = day.toLocaleDateString(localeTag, { weekday: 'short' });
                        return (
                          <div
                            key={dayKey}
                            className={`py-2.5 px-2 text-center border-r last:border-r-0 border-border/60 ${
                              isToday ? 'bg-primary/5' : ''
                            }`}
                          >
                            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                              {weekday}
                            </div>
                            <div
                              className={`mt-1 mx-auto w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold ${
                                isToday
                                  ? 'bg-primary text-primary-foreground'
                                  : 'text-foreground'
                              }`}
                            >
                              {day.getDate()}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Scrollable Hourly Grid */}
                    <div
                      ref={setWeekScrollNode}
                      data-testid="calendar-week-scroll"
                      className="max-h-[520px] overflow-y-auto"
                    >
                      <div
                        className="grid grid-cols-[56px_repeat(7,minmax(0,1fr))] relative"
                        style={{ height: `${24 * HOUR_HEIGHT_PX}px` }}
                      >
                        {/* Time Gutter */}
                        <div className="border-r border-border/60 bg-muted/10">
                          {HOURS.map((hour) => (
                            <div
                              key={hour}
                              data-testid={`week-time-gutter-${hour}`}
                              style={{ height: `${HOUR_HEIGHT_PX}px` }}
                              className={`pr-2 text-right text-[11px] text-muted-foreground select-none ${
                                isWorkingHour(hour) ? '' : 'bg-muted/25'
                              }`}
                            >
                              {hour > 0 ? (
                                <span className="relative -top-2">
                                  {`${String(hour).padStart(2, '0')}:00`}
                                </span>
                              ) : null}
                            </div>
                          ))}
                        </div>

                        {/* 7 Day Columns */}
                        {weekDays.map((day) => {
                          const dayKey = toLocalDateKey(day);
                          const isToday = dayKey === todayKey;
                          const dayEvents = eventsByDay.get(dayKey) ?? [];
                          const positioned = layoutDayEvents(dayEvents, day);

                          return (
                            <div
                              key={dayKey}
                              data-testid={`week-day-col-${dayKey}`}
                              className={`relative border-r last:border-r-0 border-border/60 ${
                                isToday ? 'bg-primary/[0.02]' : ''
                              }`}
                            >
                              {/* Hour grid lines */}
                              {HOURS.map((hour) => (
                                <div
                                  key={hour}
                                  data-testid={`week-hour-cell-${dayKey}-${hour}`}
                                  style={{ height: `${HOUR_HEIGHT_PX}px` }}
                                  className={`border-b border-border/40 ${
                                    isWorkingHour(hour) ? '' : 'bg-muted/25'
                                  }`}
                                />
                              ))}

                              {/* Positioned Event Blocks */}
                              {positioned.map(({ event, topPx, heightPx, columnIndex, totalColumns }) => {
                                const widthPct = 100 / totalColumns;
                                const leftPct = columnIndex * widthPct;
                                const blockStyle =
                                  PLATFORM_EVENT_BLOCK_CLASSES[event.meeting_platform];
                                const linkedRecordings = getLinkedRecordings(
                                  event,
                                  t('calendar.modal.linkedRecordingFallback')
                                );

                                return (
                                  <button
                                    key={event.id}
                                    type="button"
                                    onClick={() => setSelectedEventId(event.id)}
                                    data-testid={`calendar-event-${event.id}`}
                                    style={{
                                      top: `${topPx}px`,
                                      height: `${heightPx}px`,
                                      left: `calc(${leftPct}% + 2px)`,
                                      width: `calc(${widthPct}% - 4px)`,
                                    }}
                                    className={`absolute z-10 rounded-md border-l-4 px-2 py-1 text-left shadow-xs transition-colors overflow-hidden cursor-pointer ${blockStyle}`}
                                  >
                                    <div className="flex items-center justify-between gap-1">
                                      <span className="text-xs font-semibold truncate">
                                        {event.title}
                                      </span>
                                      {event.auto_record_enabled && (
                                        <span
                                          className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"
                                          aria-hidden="true"
                                        />
                                      )}
                                    </div>
                                    <div className="flex items-center justify-between gap-1 text-[10px] opacity-80">
                                      <span className="truncate">
                                        {formatShortTime(event.start_time, locale)}
                                      </span>
                                      {linkedRecordings.length > 0 && (
                                        <span
                                          data-testid={`event-recordings-badge-${event.id}`}
                                          className="inline-flex items-center gap-0.5 rounded bg-background/70 px-1 text-[9px] font-semibold text-foreground shrink-0"
                                        >
                                          <FileText className="w-2.5 h-2.5" />
                                          <span>
                                            {linkedRecordings.length === 1
                                              ? t('calendar.event.recordingSingular', { count: 1 })
                                              : t('calendar.event.recordingsCount', {
                                                  count: linkedRecordings.length,
                                                })}
                                          </span>
                                        </span>
                                      )}
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Month Grid View */}
            {viewMode === 'month' && (
              <div
                data-testid="calendar-month-grid"
                className="rounded-xl border border-border bg-card overflow-hidden"
              >
                {/* Weekday Header */}
                <div className="grid grid-cols-7 border-b border-border bg-muted/20">
                  {weekDays.map((day) => (
                    <div
                      key={day.getDay()}
                      className="py-2 text-center text-[11px] font-semibold uppercase tracking-wider text-muted-foreground border-r last:border-r-0 border-border/60"
                    >
                      {day.toLocaleDateString(localeTag, { weekday: 'short' })}
                    </div>
                  ))}
                </div>

                {/* Month Day Cells */}
                <div className="grid grid-cols-7">
                  {monthDays.map((day) => {
                    const dayKey = toLocalDateKey(day);
                    const isToday = dayKey === todayKey;
                    const isCurrentMonth = day.getMonth() === currentDate.getMonth();
                    const dayEvents = eventsByDay.get(dayKey) ?? [];

                    return (
                      <div
                        key={dayKey}
                        data-testid={`month-day-cell-${dayKey}`}
                        className={`min-h-[104px] sm:min-h-[118px] p-1.5 border-b border-r border-border/60 flex flex-col gap-1 ${
                          isToday ? 'bg-primary/[0.03]' : isCurrentMonth ? '' : 'bg-muted/20'
                        }`}
                      >
                        <div className="flex justify-end">
                          <span
                            className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold ${
                              isToday
                                ? 'bg-primary text-primary-foreground'
                                : isCurrentMonth
                                  ? 'text-foreground'
                                  : 'text-muted-foreground/60'
                            }`}
                          >
                            {day.getDate()}
                          </span>
                        </div>

                        <div className="space-y-1 overflow-y-auto max-h-[84px]">
                          {dayEvents.map((event) => {
                            const chipStyle = PLATFORM_EVENT_BLOCK_CLASSES[event.meeting_platform];
                            const linkedRecordings = getLinkedRecordings(
                              event,
                              t('calendar.modal.linkedRecordingFallback')
                            );
                            return (
                              <button
                                key={event.id}
                                type="button"
                                onClick={() => setSelectedEventId(event.id)}
                                data-testid={`calendar-event-${event.id}`}
                                className={`w-full rounded px-1.5 py-0.5 text-left border-l-2 text-[11px] font-medium flex items-center justify-between gap-1 transition-colors cursor-pointer ${chipStyle}`}
                              >
                                <span className="truncate">
                                  <span className="opacity-75 mr-1">
                                    {formatShortTime(event.start_time, locale)}
                                  </span>
                                  <span>{event.title}</span>
                                </span>
                                {linkedRecordings.length > 0 && (
                                  <span
                                    data-testid={`event-recordings-badge-${event.id}`}
                                    className="inline-flex items-center gap-0.5 rounded bg-background/70 px-1 text-[9px] font-semibold text-foreground shrink-0"
                                  >
                                    <FileText className="w-2.5 h-2.5" />
                                    <span>
                                      {linkedRecordings.length === 1
                                        ? t('calendar.event.recordingSingular', { count: 1 })
                                        : t('calendar.event.recordingsCount', {
                                            count: linkedRecordings.length,
                                          })}
                                    </span>
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Event Detail Modal */}
      <Dialog
        open={selectedEvent !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedEventId(null);
        }}
      >
        {selectedEvent && (
          <DialogContent data-testid="calendar-event-modal" className="sm:max-w-lg">
            <DialogHeader className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 pr-6">
                <DialogTitle className="text-lg font-bold text-foreground">
                  {selectedEvent.title}
                </DialogTitle>
                {selectedEvent.meeting_platform !== 'none' && (
                  <Badge
                    variant="outline"
                    className={`text-[11px] font-medium ${PLATFORM_BADGE_CLASSES[selectedEvent.meeting_platform]}`}
                  >
                    <Video className="w-3 h-3 mr-1" />
                    {t(`calendar.event.platform.${selectedEvent.meeting_platform}`)}
                  </Badge>
                )}
              </div>
              <DialogDescription className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {formatMeetingTimeRange(selectedEvent.start_time, selectedEvent.end_time, locale)}
                </span>
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 pt-1">
              {/* Organizer & Attendees */}
              <div className="space-y-1.5 text-xs text-muted-foreground">
                {selectedEvent.organizer_email && (
                  <div>
                    {t('calendar.event.organizer', { email: selectedEvent.organizer_email })}
                  </div>
                )}
                {typeof selectedEvent.attendees_count === 'number' && (
                  <div className="inline-flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" />
                    <span>
                      {t('calendar.event.attendeesCount', { count: selectedEvent.attendees_count })}
                    </span>
                  </div>
                )}
              </div>

              {/* Description */}
              {selectedEvent.description && (
                <div className="rounded-lg border border-border/70 bg-muted/30 p-3 text-xs text-muted-foreground whitespace-pre-wrap">
                  <div className="font-semibold text-foreground mb-1">
                    {t('calendar.modal.description')}
                  </div>
                  {selectedEvent.description}
                </div>
              )}

              {/* Join Meeting & Capability-Guarded Auto-Record */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/70">
                {selectedEvent.meeting_url ? (
                  <Button variant="outline" size="sm" asChild className="gap-1.5 text-xs font-semibold">
                    <a
                      href={selectedEvent.meeting_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid={`join-meeting-link-${selectedEvent.id}`}
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>{t('calendar.event.joinMeeting')}</span>
                    </a>
                  </Button>
                ) : (
                  <div />
                )}

                {selectedEvent.meeting_platform !== 'none' && (() => {
                  const { isAvailable, isComingSoon } = getAutoRecordCapabilityStatus(
                    selectedEvent.meeting_platform,
                    capabilities
                  );
                  return (
                    <div className="flex items-center gap-2.5">
                      <div className="flex items-center gap-1.5">
                        <Label
                          htmlFor={`auto-record-${selectedEvent.id}`}
                          className="text-xs font-medium cursor-pointer"
                        >
                          {t('calendar.event.autoRecord')}
                        </Label>
                        {isComingSoon && (
                          <Badge
                            variant="secondary"
                            data-testid="auto-record-coming-soon"
                            title={t('calendar.event.comingSoonHint')}
                            className="text-[10px] px-1.5 py-0 font-semibold"
                          >
                            {t('calendar.event.comingSoon')}
                          </Badge>
                        )}
                      </div>
                      <Switch
                        id={`auto-record-${selectedEvent.id}`}
                        checked={isAvailable ? selectedEvent.auto_record_enabled : false}
                        disabled={!isAvailable}
                        onCheckedChange={(checked) =>
                          handleToggleAutoRecord(selectedEvent.id, checked)
                        }
                        aria-label={t('calendar.event.autoRecord')}
                      />
                    </div>
                  );
                })()}
              </div>

              {/* Linked Recordings List */}
              {selectedLinkedRecordings.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-border/70">
                  <div className="text-xs font-semibold text-foreground">
                    {t('calendar.modal.linkedRecordingsTitle')} ({selectedLinkedRecordings.length})
                  </div>
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {selectedLinkedRecordings.map((rec) => {
                      const durationLabel = formatRecordingDuration(rec.duration_seconds);
                      const isUnlinkingThis = unlinkingRecordingId === rec.id;

                      return (
                        <div
                          key={rec.id}
                          data-testid={`linked-recording-item-${rec.id}`}
                          className="rounded-lg border border-primary/20 bg-primary/5 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0">
                              <FileText className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-foreground truncate">
                                {rec.title || t('calendar.modal.linkedRecordingFallback')}
                              </div>
                              {(durationLabel || rec.status) && (
                                <div className="flex items-center gap-2 text-[11px] text-muted-foreground mt-0.5">
                                  {durationLabel && <span>{durationLabel}</span>}
                                  {rec.status && (
                                    <Badge
                                      variant="secondary"
                                      className="text-[10px] px-1.5 py-0 font-medium capitalize"
                                    >
                                      {rec.status}
                                    </Badge>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <Button variant="default" size="sm" asChild className="text-xs">
                              <Link
                                href={`/recordings/${rec.id}`}
                                data-testid={`open-transcript-link-${rec.id}`}
                              >
                                {t('calendar.modal.openTranscript')}
                              </Link>
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={isUnlinkingThis}
                              onClick={() => handleUnlinkRecording(rec.id)}
                              data-testid={`unlink-recording-btn-${rec.id}`}
                              className="gap-1 text-xs"
                            >
                              <Unlink className="w-3.5 h-3.5" />
                              <span>
                                {isUnlinkingThis
                                  ? t('calendar.modal.unlinking')
                                  : t('calendar.modal.unlinkRecording')}
                              </span>
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Add Recording Picker & Record CTA (Always Available) */}
              <div className="space-y-3 pt-2 border-t border-border/70">
                <div className="text-xs font-semibold text-foreground">
                  {t('calendar.modal.addRecording')}
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={recordingSearch}
                    onChange={(e) => setRecordingSearch(e.target.value)}
                    placeholder={t('calendar.modal.searchRecordingsPlaceholder')}
                    data-testid="recording-search-input"
                    className="w-full h-8 pl-8 pr-3 rounded-md border border-border bg-background text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <select
                    value={selectedRecordingId}
                    onChange={(e) => setSelectedRecordingId(e.target.value)}
                    disabled={isLoadingRecordings || filteredRecordings.length === 0}
                    data-testid="recording-select"
                    aria-label={t('calendar.modal.addRecording')}
                    className="flex-1 h-8 px-2.5 rounded-md border border-border bg-background text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:opacity-60"
                  >
                    <option value="">
                      {isLoadingRecordings
                        ? t('calendar.modal.loadingRecordings')
                        : filteredRecordings.length === 0
                          ? t('calendar.modal.noRecordingsFound')
                          : t('calendar.modal.selectRecordingPlaceholder')}
                    </option>
                    {filteredRecordings.map((rec) => (
                      <option key={rec.id} value={rec.id}>
                        {rec.title || rec.original_filename}
                      </option>
                    ))}
                  </select>

                  <Button
                    type="button"
                    variant="default"
                    size="sm"
                    disabled={!selectedRecordingId || isAddingRecording || isLoadingRecordings}
                    onClick={handleAddRecording}
                    data-testid="link-recording-confirm-btn"
                    className="shrink-0 text-xs"
                  >
                    {isAddingRecording
                      ? t('calendar.modal.linking')
                      : t('calendar.modal.linkRecordingBtn')}
                  </Button>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  asChild
                  className="w-full gap-1.5 text-xs font-semibold"
                >
                  <Link
                    href={`/dashboard?title=${encodeURIComponent(selectedEvent.title)}`}
                    data-testid="record-for-meeting-btn"
                  >
                    <Mic className="w-3.5 h-3.5" />
                    <span>{t('calendar.modal.recordForMeeting')}</span>
                  </Link>
                </Button>
              </div>
            </div>
          </DialogContent>
        )}
      </Dialog>

      <Footer />
    </div>
  );
};
