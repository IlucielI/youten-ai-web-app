'use client';

import React, { useEffect } from 'react';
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
} from 'lucide-react';
import { Navbar } from '@/components/organisms/navbar';
import { Footer } from '@/components/organisms/footer';
import { Button } from '@/components/atoms/button';
import { Badge } from '@/components/atoms/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/atoms/card';
import { Skeleton } from '@/components/atoms/skeleton';
import { Switch } from '@/components/atoms/switch';
import { Label } from '@/components/atoms/label';
import { useAuthStore } from '@/stores/auth.store';
import { useCalendarStore } from '@/stores/calendar.store';
import { useMeetingBotStore } from '@/stores/meeting-bot.store';
import { useTranslation } from '@/locales';
import type { CalendarEventDTO } from '@/server/dtos/calendar.dto';
import type { MeetingBotCapabilities } from '@/server/dtos/meeting-bot.dto';
import { toast } from 'sonner';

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
    clearError,
  } = useCalendarStore();
  const { capabilities, fetchCapabilities } = useMeetingBotStore();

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

  useEffect(() => {
    if (!user || !connection?.connected) return;
    void fetchEvents();
  }, [user, connection?.connected, fetchEvents]);

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
  };

  const handleSyncNow = async () => {
    try {
      await syncNow();
      toast.success(t('calendar.toast.syncSuccess'));
    } catch {
      toast.error(t('calendar.toast.syncError'));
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

  const isConnected = Boolean(connection?.connected);
  const isInitialLoading = (isLoadingStatus && connection === null) || (isConnected && isLoadingEvents && events.length === 0);

  return (
    <div data-testid="dashboard-calendar-page" className="min-h-screen bg-background text-foreground font-sans flex flex-col">
      <Navbar
        user={{ name: user.full_name || user.email, email: user.email }}
        onLogout={handleLogout}
        currentPath="/dashboard/calendar"
      />

      <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 flex-1">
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
            <p className="text-sm text-muted-foreground mt-1">
              {t('calendar.header.subtitle')}
            </p>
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

        {/* Connected Empty Events State */}
        {!isInitialLoading && isConnected && events.length === 0 && (
          <Card data-testid="calendar-empty-events" className="border-dashed border-border bg-card/60">
            <CardContent className="py-12 flex flex-col items-center text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-muted text-muted-foreground flex items-center justify-center">
                <Calendar className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-foreground">
                  {t('calendar.emptyEvents.title')}
                </h2>
                <p className="text-sm text-muted-foreground max-w-md">
                  {t('calendar.emptyEvents.description')}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleSyncNow}
                disabled={isSyncing}
                className="gap-1.5 mt-2"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>{isSyncing ? t('calendar.header.syncing') : t('calendar.header.syncNow')}</span>
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Connected Upcoming Meetings List */}
        {!isInitialLoading && isConnected && events.length > 0 && (
          <div data-testid="calendar-events-list" className="space-y-3">
            {events.map((event) => {
              const { isAvailable, isComingSoon } = getAutoRecordCapabilityStatus(
                event.meeting_platform,
                capabilities
              );
              const platformLabel = t(`calendar.event.platform.${event.meeting_platform}`);
              const timeRange = formatMeetingTimeRange(event.start_time, event.end_time, locale);

              return (
                <Card
                  key={event.id}
                  data-testid={`calendar-event-card-${event.id}`}
                  className="border-border bg-card hover:border-border/80 transition-colors"
                >
                  <CardContent className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-2 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold text-foreground truncate">
                          {event.title}
                        </h3>
                        <Badge
                          variant="outline"
                          className={`text-[11px] font-medium ${PLATFORM_BADGE_CLASSES[event.meeting_platform]}`}
                        >
                          <Video className="w-3 h-3 mr-1" />
                          {platformLabel}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        {timeRange && (
                          <span className="inline-flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5" />
                            <span>{timeRange}</span>
                          </span>
                        )}
                        {typeof event.attendees_count === 'number' && (
                          <span className="inline-flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5" />
                            <span>
                              {t('calendar.event.attendeesCount', { count: event.attendees_count })}
                            </span>
                          </span>
                        )}
                        {event.organizer_email && (
                          <span className="truncate">
                            {t('calendar.event.organizer', { email: event.organizer_email })}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 shrink-0">
                      {event.meeting_url && (
                        <Button variant="outline" size="sm" asChild className="gap-1.5 text-xs font-semibold">
                          <a
                            href={event.meeting_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            data-testid={`join-meeting-link-${event.id}`}
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>{t('calendar.event.joinMeeting')}</span>
                          </a>
                        </Button>
                      )}

                      <div className="flex items-center gap-2.5 pl-2 border-l border-border">
                        <div className="flex flex-col items-end gap-0.5">
                          <div className="flex items-center gap-1.5">
                            <Label
                              htmlFor={`auto-record-${event.id}`}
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
                        </div>

                        <Switch
                          id={`auto-record-${event.id}`}
                          checked={isAvailable ? event.auto_record_enabled : false}
                          disabled={!isAvailable}
                          onCheckedChange={(checked) => handleToggleAutoRecord(event.id, checked)}
                          aria-label={t('calendar.event.autoRecord')}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};
