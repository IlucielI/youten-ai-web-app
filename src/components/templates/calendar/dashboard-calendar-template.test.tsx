import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { DashboardCalendarTemplate } from './dashboard-calendar-template';
import { useAuthStore } from '@/stores/auth.store';
import { useCalendarStore } from '@/stores/calendar.store';
import { useMeetingBotStore } from '@/stores/meeting-bot.store';
import type { CalendarEventDTO } from '@/server/dtos/calendar.dto';

const mockReplace = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    replace: mockReplace,
    push: vi.fn(),
  }),
}));

vi.mock('@/components/organisms/navbar', () => ({
  Navbar: ({ currentPath }: { currentPath?: string }) => (
    <nav data-testid="mock-navbar" data-current-path={currentPath} />
  ),
}));

vi.mock('@/components/organisms/footer', () => ({
  Footer: () => <footer data-testid="mock-footer" />,
}));

vi.mock('@/stores/auth.store', () => ({
  useAuthStore: vi.fn(),
}));

vi.mock('@/stores/calendar.store', () => ({
  useCalendarStore: vi.fn(),
}));

vi.mock('@/stores/meeting-bot.store', () => ({
  useMeetingBotStore: vi.fn(),
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const mockUser = {
  id: 'user-1',
  email: 'user@example.com',
  full_name: 'Bayu Anugerah',
};

const mockEvents: CalendarEventDTO[] = [
  {
    id: 'evt-1',
    google_event_id: 'g-evt-1',
    title: 'Weekly Engineering Sync',
    start_time: '2026-12-20T09:00:00Z',
    end_time: '2026-12-20T10:00:00Z',
    scheduled_dispatch_at: '2026-12-20T08:58:00Z',
    meeting_url: 'https://meet.google.com/abc-defg-hij',
    meeting_platform: 'google_meet',
    organizer_email: 'lead@example.com',
    attendees_count: 6,
    user_response_status: 'accepted',
    auto_record_enabled: false,
    dispatch_status: 'PENDING',
    created_at: '2026-12-19T00:00:00Z',
  },
  {
    id: 'evt-2',
    google_event_id: 'g-evt-2',
    title: 'Product Design Review',
    start_time: '2026-12-20T13:00:00Z',
    end_time: '2026-12-20T14:00:00Z',
    scheduled_dispatch_at: '2026-12-20T12:58:00Z',
    meeting_url: 'https://zoom.us/j/123456789',
    meeting_platform: 'zoom',
    attendees_count: 4,
    user_response_status: 'accepted',
    auto_record_enabled: false,
    dispatch_status: 'PENDING',
    created_at: '2026-12-19T00:00:00Z',
  },
];

describe('DashboardCalendarTemplate', () => {
  const fetchUserMock = vi.fn();
  const logoutMock = vi.fn();
  const fetchStatusMock = vi.fn();
  const fetchEventsMock = vi.fn();
  const syncNowMock = vi.fn();
  const toggleAutoRecordMock = vi.fn();
  const clearErrorMock = vi.fn();
  const fetchCapabilitiesMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();

    vi.mocked(useAuthStore).mockReturnValue({
      user: mockUser as never,
      isInitialized: true,
      isLoading: false,
      fetchUser: fetchUserMock,
      logout: logoutMock,
      setUser: vi.fn(),
      reset: vi.fn(),
    });

    vi.mocked(useMeetingBotStore).mockReturnValue({
      capabilities: {
        google_meet: 'coming_soon',
        zoom: 'coming_soon',
        ms_teams: 'coming_soon',
        discord: 'available',
      },
      fetchCapabilities: fetchCapabilitiesMock,
    } as never);
  });

  it('renders loading skeleton while fetching initial status', () => {
    vi.mocked(useCalendarStore).mockReturnValue({
      connection: null,
      events: [],
      totalEvents: 0,
      isLoadingStatus: true,
      isLoadingEvents: false,
      isSyncing: false,
      isUpdatingSettings: false,
      error: null,
      fetchStatus: fetchStatusMock,
      fetchEvents: fetchEventsMock,
      syncNow: syncNowMock,
      toggleAutoRecord: toggleAutoRecordMock,
      clearError: clearErrorMock,
    } as never);

    render(<DashboardCalendarTemplate />);

    expect(screen.getByTestId('calendar-loading-skeleton')).toBeInTheDocument();
    expect(screen.getByTestId('mock-navbar')).toHaveAttribute(
      'data-current-path',
      '/dashboard/calendar'
    );
  });

  it('renders not-connected CTA linking to /settings?tab=integrations', () => {
    vi.mocked(useCalendarStore).mockReturnValue({
      connection: {
        connected: false,
        is_auto_record_enabled: false,
        lead_time_minutes: 2,
        status: 'disconnected',
      },
      events: [],
      totalEvents: 0,
      isLoadingStatus: false,
      isLoadingEvents: false,
      isSyncing: false,
      isUpdatingSettings: false,
      error: null,
      fetchStatus: fetchStatusMock,
      fetchEvents: fetchEventsMock,
      syncNow: syncNowMock,
      toggleAutoRecord: toggleAutoRecordMock,
      clearError: clearErrorMock,
    } as never);

    render(<DashboardCalendarTemplate />);

    const cta = screen.getByTestId('calendar-connect-cta');
    expect(cta).toBeInTheDocument();
    expect(cta).toHaveAttribute('href', '/settings?tab=integrations');
  });

  it('renders connected upcoming meetings, Join Meeting link, Sync Now button, and coming_soon disabled Auto-Record toggle', async () => {
    syncNowMock.mockResolvedValue(undefined);

    vi.mocked(useCalendarStore).mockReturnValue({
      connection: {
        connected: true,
        google_email: 'bayu@gmail.com',
        is_auto_record_enabled: true,
        lead_time_minutes: 2,
        status: 'connected',
      },
      events: mockEvents,
      totalEvents: 2,
      isLoadingStatus: false,
      isLoadingEvents: false,
      isSyncing: false,
      isUpdatingSettings: false,
      error: null,
      fetchStatus: fetchStatusMock,
      fetchEvents: fetchEventsMock,
      syncNow: syncNowMock,
      toggleAutoRecord: toggleAutoRecordMock,
      clearError: clearErrorMock,
    } as never);

    render(<DashboardCalendarTemplate />);

    expect(screen.getByTestId('calendar-connected-email')).toHaveTextContent('bayu@gmail.com');
    expect(screen.getByText('Weekly Engineering Sync')).toBeInTheDocument();
    expect(screen.getByText('Product Design Review')).toBeInTheDocument();
    expect(screen.getByText('Google Meet')).toBeInTheDocument();
    expect(screen.getByText('Zoom')).toBeInTheDocument();
    expect(screen.getByText(/6 (attendees|peserta)/i)).toBeInTheDocument();

    const joinLink = screen.getByTestId('join-meeting-link-evt-1');
    expect(joinLink).toHaveAttribute('href', 'https://meet.google.com/abc-defg-hij');
    expect(joinLink).toHaveAttribute('target', '_blank');

    // Coming Soon badges & disabled Auto-Record switches
    const comingSoonBadges = screen.getAllByTestId('auto-record-coming-soon');
    expect(comingSoonBadges).toHaveLength(2);
    const switches = screen.getAllByRole('switch');
    expect(switches[0]).toBeDisabled();
    expect(switches[1]).toBeDisabled();

    // Sync Now triggers syncNow()
    fireEvent.click(screen.getByTestId('calendar-sync-btn'));
    await waitFor(() => {
      expect(syncNowMock).toHaveBeenCalledTimes(1);
    });
  });

  it('enables Auto-Record toggle when platform capability is available and calls toggleAutoRecord', async () => {
    toggleAutoRecordMock.mockResolvedValue(undefined);

    vi.mocked(useMeetingBotStore).mockReturnValue({
      capabilities: {
        google_meet: 'coming_soon',
        zoom: 'available',
        ms_teams: 'coming_soon',
        discord: 'available',
      },
      fetchCapabilities: fetchCapabilitiesMock,
    } as never);

    vi.mocked(useCalendarStore).mockReturnValue({
      connection: {
        connected: true,
        google_email: 'bayu@gmail.com',
        is_auto_record_enabled: true,
        lead_time_minutes: 2,
        status: 'connected',
      },
      events: mockEvents,
      totalEvents: 2,
      isLoadingStatus: false,
      isLoadingEvents: false,
      isSyncing: false,
      isUpdatingSettings: false,
      error: null,
      fetchStatus: fetchStatusMock,
      fetchEvents: fetchEventsMock,
      syncNow: syncNowMock,
      toggleAutoRecord: toggleAutoRecordMock,
      clearError: clearErrorMock,
    } as never);

    render(<DashboardCalendarTemplate />);

    const switches = screen.getAllByRole('switch');
    expect(switches[0]).toBeDisabled(); // google_meet is coming_soon
    expect(switches[1]).not.toBeDisabled(); // zoom is available

    fireEvent.click(switches[1]);
    await waitFor(() => {
      expect(toggleAutoRecordMock).toHaveBeenCalledWith('evt-2', true);
    });
  });

  it('renders error banner and empty events state when connected with 0 meetings', () => {
    vi.mocked(useCalendarStore).mockReturnValue({
      connection: {
        connected: true,
        google_email: 'bayu@gmail.com',
        is_auto_record_enabled: false,
        lead_time_minutes: 2,
        status: 'connected',
      },
      events: [],
      totalEvents: 0,
      isLoadingStatus: false,
      isLoadingEvents: false,
      isSyncing: false,
      isUpdatingSettings: false,
      error: 'Calendar sync failed',
      fetchStatus: fetchStatusMock,
      fetchEvents: fetchEventsMock,
      syncNow: syncNowMock,
      toggleAutoRecord: toggleAutoRecordMock,
      clearError: clearErrorMock,
    } as never);

    render(<DashboardCalendarTemplate />);

    expect(screen.getByTestId('calendar-error-banner')).toHaveTextContent('Calendar sync failed');
    expect(screen.getByTestId('calendar-empty-events')).toBeInTheDocument();
  });
});
