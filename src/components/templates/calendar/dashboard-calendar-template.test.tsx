import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { DashboardCalendarTemplate } from './dashboard-calendar-template';
import { useAuthStore } from '@/stores/auth.store';
import { useCalendarStore } from '@/stores/calendar.store';
import { useMeetingBotStore } from '@/stores/meeting-bot.store';
import { apiFetch } from '@/lib/api-client';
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

vi.mock('@/lib/api-client', () => ({
  apiFetch: vi.fn(),
}));

const mockUser = {
  id: 'user-1',
  email: 'user@example.com',
  full_name: 'Bayu Anugerah',
};

function makeTodayIso(hour: number, minute = 0): string {
  const d = new Date();
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

const mockEvents: CalendarEventDTO[] = [
  {
    id: 'evt-1',
    google_event_id: 'g-evt-1',
    title: 'Weekly Engineering Sync',
    description: 'Discuss sprint velocity and architecture.',
    start_time: makeTodayIso(9, 0),
    end_time: makeTodayIso(10, 0),
    scheduled_dispatch_at: makeTodayIso(8, 58),
    meeting_url: 'https://meet.google.com/abc-defg-hij',
    meeting_platform: 'google_meet',
    organizer_email: 'lead@example.com',
    attendees_count: 6,
    user_response_status: 'accepted',
    auto_record_enabled: false,
    dispatch_status: 'PENDING',
    recording_id: 'rec-123',
    recording_title: 'Sprint Sync Recording',
    created_at: makeTodayIso(0, 0),
  },
  {
    id: 'evt-2',
    google_event_id: 'g-evt-2',
    title: 'Product Design Review',
    start_time: makeTodayIso(13, 0),
    end_time: makeTodayIso(14, 0),
    scheduled_dispatch_at: makeTodayIso(12, 58),
    meeting_url: 'https://zoom.us/j/123456789',
    meeting_platform: 'zoom',
    attendees_count: 4,
    user_response_status: 'accepted',
    auto_record_enabled: false,
    dispatch_status: 'PENDING',
    created_at: makeTodayIso(0, 0),
  },
  {
    id: 'evt-3',
    google_event_id: 'g-evt-3',
    title: 'Offline Coffee Chat',
    start_time: makeTodayIso(16, 0),
    end_time: makeTodayIso(16, 30),
    scheduled_dispatch_at: makeTodayIso(15, 58),
    meeting_url: '',
    meeting_platform: 'none',
    user_response_status: 'accepted',
    auto_record_enabled: false,
    dispatch_status: 'SKIPPED_MANUAL',
    created_at: makeTodayIso(0, 0),
  },
];

describe('DashboardCalendarTemplate', () => {
  const fetchUserMock = vi.fn();
  const logoutMock = vi.fn();
  const fetchStatusMock = vi.fn();
  const fetchEventsMock = vi.fn();
  const syncNowMock = vi.fn();
  const toggleAutoRecordMock = vi.fn();
  const addEventRecordingMock = vi.fn();
  const removeEventRecordingMock = vi.fn();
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

  it('renders Week view by default, fetches range events, and handles Sync Now', async () => {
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
      totalEvents: 3,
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
    expect(screen.getByTestId('calendar-week-grid')).toBeInTheDocument();
    expect(screen.queryByTestId('calendar-month-grid')).not.toBeInTheDocument();
    expect(screen.getByTestId('calendar-event-evt-1')).toBeInTheDocument();
    expect(screen.getByTestId('calendar-event-evt-2')).toBeInTheDocument();

    await waitFor(() => {
      expect(fetchEventsMock).toHaveBeenCalledWith(
        expect.objectContaining({
          start_date: expect.any(String),
          end_date: expect.any(String),
          limit: 100,
        })
      );
    });

    fireEvent.click(screen.getByTestId('calendar-sync-btn'));
    await waitFor(() => {
      expect(syncNowMock).toHaveBeenCalledWith(
        expect.objectContaining({
          start_date: expect.any(String),
          end_date: expect.any(String),
          limit: 100,
        })
      );
    });
  });

  it('switches between Week and Month views and navigates with Prev, Next, and Today', async () => {
    vi.mocked(useCalendarStore).mockReturnValue({
      connection: {
        connected: true,
        google_email: 'bayu@gmail.com',
        is_auto_record_enabled: true,
        lead_time_minutes: 2,
        status: 'connected',
      },
      events: mockEvents,
      totalEvents: 3,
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

    const initialWeekLabel = screen.getByTestId('calendar-range-label').textContent;

    // Next week
    fireEvent.click(screen.getByTestId('calendar-next-btn'));
    const nextWeekLabel = screen.getByTestId('calendar-range-label').textContent;
    expect(nextWeekLabel).not.toEqual(initialWeekLabel);

    // Back to Today
    fireEvent.click(screen.getByTestId('calendar-today-btn'));
    expect(screen.getByTestId('calendar-range-label').textContent).toEqual(initialWeekLabel);

    // Switch to Month view
    fireEvent.click(screen.getByTestId('view-month-btn'));
    expect(screen.getByTestId('calendar-month-grid')).toBeInTheDocument();
    expect(screen.queryByTestId('calendar-week-grid')).not.toBeInTheDocument();
    expect(screen.getByTestId('calendar-event-evt-1')).toBeInTheDocument();

    const monthLabel = screen.getByTestId('calendar-range-label').textContent;
    fireEvent.click(screen.getByTestId('calendar-prev-btn'));
    expect(screen.getByTestId('calendar-range-label').textContent).not.toEqual(monthLabel);

    // Switch back to Week view
    fireEvent.click(screen.getByTestId('view-week-btn'));
    expect(screen.getByTestId('calendar-week-grid')).toBeInTheDocument();
  });

  it('renders empty days cleanly in Week and Month views without blocking banner', () => {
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
    expect(screen.getByTestId('calendar-week-grid')).toBeInTheDocument();
    expect(screen.queryByTestId('calendar-empty-events')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('view-month-btn'));
    expect(screen.getByTestId('calendar-month-grid')).toBeInTheDocument();
    expect(screen.queryByTestId('calendar-empty-events')).not.toBeInTheDocument();
  });

  it('opens Event Detail Modal with Join Meeting, coming_soon Auto-Record, and Open Transcript & Summary link', async () => {
    vi.mocked(useCalendarStore).mockReturnValue({
      connection: {
        connected: true,
        google_email: 'bayu@gmail.com',
        is_auto_record_enabled: true,
        lead_time_minutes: 2,
        status: 'connected',
      },
      events: mockEvents,
      totalEvents: 3,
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

    fireEvent.click(screen.getByTestId('calendar-event-evt-1'));

    const modal = await screen.findByTestId('calendar-event-modal');
    expect(modal).toBeInTheDocument();
    expect(modal).toHaveTextContent('Weekly Engineering Sync');
    expect(modal).toHaveTextContent('Discuss sprint velocity and architecture.');
    expect(modal).toHaveTextContent('lead@example.com');
    expect(modal).toHaveTextContent('Google Meet');

    const joinLink = screen.getByTestId('join-meeting-link-evt-1');
    expect(joinLink).toHaveAttribute('href', 'https://meet.google.com/abc-defg-hij');
    expect(joinLink).toHaveAttribute('target', '_blank');

    expect(screen.getByTestId('auto-record-coming-soon')).toBeInTheDocument();
    expect(screen.getByRole('switch')).toBeDisabled();

    expect(modal).toHaveTextContent('Sprint Sync Recording');
    const transcriptLink = screen.getByTestId('open-transcript-link-rec-123');
    expect(transcriptLink).toHaveAttribute('href', '/recordings/rec-123');
  });

  it('enables Auto-Record toggle in modal when capability is available and hides it for platform none', async () => {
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
      totalEvents: 3,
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

    // Open evt-2 (zoom -> available)
    fireEvent.click(screen.getByTestId('calendar-event-evt-2'));
    const switchBtn = await screen.findByRole('switch');
    expect(switchBtn).not.toBeDisabled();

    fireEvent.click(switchBtn);
    await waitFor(() => {
      expect(toggleAutoRecordMock).toHaveBeenCalledWith('evt-2', true);
    });

    // Close modal via Escape and open evt-3 (none -> no Auto-Record, no Join Meeting)
    fireEvent.keyDown(document.activeElement || document.body, { key: 'Escape' });
    fireEvent.click(screen.getByTestId('calendar-event-evt-3'));
    const modal3 = await screen.findByTestId('calendar-event-modal');
    expect(modal3).toHaveTextContent('Offline Coffee Chat');
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    expect(screen.queryByTestId('join-meeting-link-evt-3')).not.toBeInTheDocument();
    expect(screen.queryByTestId('open-transcript-link-rec-123')).not.toBeInTheDocument();
  });

  it('links an existing recording and renders Record / Upload for Meeting CTA when unlinked', async () => {
    addEventRecordingMock.mockResolvedValue(true);
    vi.mocked(apiFetch).mockResolvedValue({
      status: 'success',
      data: {
        items: [
          {
            id: 'rec-999',
            title: 'Design Review Recording',
            original_filename: 'design-review.mp3',
            file_size_bytes: 1024,
            duration_seconds: 120,
            source_type: 'upload',
            status: 'completed',
            selected_template: 'meeting',
            output_language: 'en',
            created_at: makeTodayIso(12, 0),
            updated_at: makeTodayIso(12, 0),
          },
          {
            id: 'rec-888',
            title: 'Other Call',
            original_filename: 'other.mp3',
            file_size_bytes: 1024,
            duration_seconds: 60,
            source_type: 'upload',
            status: 'completed',
            selected_template: 'meeting',
            output_language: 'en',
            created_at: makeTodayIso(11, 0),
            updated_at: makeTodayIso(11, 0),
          },
        ],
        pagination: { page: 1, limit: 50, total_items: 2, total_pages: 1 },
      },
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
      totalEvents: 3,
      isLoadingStatus: false,
      isLoadingEvents: false,
      isSyncing: false,
      isUpdatingSettings: false,
      error: null,
      fetchStatus: fetchStatusMock,
      fetchEvents: fetchEventsMock,
      syncNow: syncNowMock,
      toggleAutoRecord: toggleAutoRecordMock,
      addEventRecording: addEventRecordingMock,
      removeEventRecording: removeEventRecordingMock,
      clearError: clearErrorMock,
    } as never);

    render(<DashboardCalendarTemplate />);

    // Open evt-2 (unlinked)
    fireEvent.click(screen.getByTestId('calendar-event-evt-2'));

    await waitFor(() => {
      expect(apiFetch).toHaveBeenCalledWith('/api/recordings?limit=50');
    });

    const recordCta = screen.getByTestId('record-for-meeting-btn');
    expect(recordCta).toHaveAttribute(
      'href',
      `/dashboard?title=${encodeURIComponent('Product Design Review')}`
    );

    const searchInput = screen.getByTestId('recording-search-input');
    fireEvent.change(searchInput, { target: { value: 'Design' } });

    const select = screen.getByTestId('recording-select') as HTMLSelectElement;
    await waitFor(() => {
      expect(select.options.length).toBe(2);
    });

    fireEvent.change(select, { target: { value: 'rec-999' } });
    fireEvent.click(screen.getByTestId('link-recording-confirm-btn'));

    await waitFor(() => {
      expect(addEventRecordingMock).toHaveBeenCalledWith(
        'evt-2',
        expect.objectContaining({
          id: 'rec-999',
          title: 'Design Review Recording',
        })
      );
    });
  });

  it('unlinks a linked recording from the Event Detail Modal', async () => {
    removeEventRecordingMock.mockResolvedValue(true);

    vi.mocked(useCalendarStore).mockReturnValue({
      connection: {
        connected: true,
        google_email: 'bayu@gmail.com',
        is_auto_record_enabled: true,
        lead_time_minutes: 2,
        status: 'connected',
      },
      events: mockEvents,
      totalEvents: 3,
      isLoadingStatus: false,
      isLoadingEvents: false,
      isSyncing: false,
      isUpdatingSettings: false,
      error: null,
      fetchStatus: fetchStatusMock,
      fetchEvents: fetchEventsMock,
      syncNow: syncNowMock,
      toggleAutoRecord: toggleAutoRecordMock,
      addEventRecording: addEventRecordingMock,
      removeEventRecording: removeEventRecordingMock,
      clearError: clearErrorMock,
    } as never);

    render(<DashboardCalendarTemplate />);

    // Open evt-1 (linked to rec-123)
    fireEvent.click(screen.getByTestId('calendar-event-evt-1'));

    const unlinkBtn = await screen.findByTestId('unlink-recording-btn-rec-123');
    fireEvent.click(unlinkBtn);

    await waitFor(() => {
      expect(removeEventRecordingMock).toHaveBeenCalledWith('evt-1', 'rec-123');
    });
  });

  it('displays recording count badges on Week & Month grid and supports multi-recording list, add, and unlink in modal', async () => {
    addEventRecordingMock.mockResolvedValue(true);
    removeEventRecordingMock.mockResolvedValue(true);

    const multiRecordingEvents: CalendarEventDTO[] = [
      {
        ...mockEvents[0],
        recordings: [
          {
            id: 'rec-123',
            title: 'Sprint Sync Part 1',
            status: 'completed',
            duration_seconds: 185,
          },
          {
            id: 'rec-456',
            title: 'Sprint Sync Part 2',
            status: 'completed',
            duration_seconds: 90,
          },
        ],
      },
      mockEvents[1],
    ];

    vi.mocked(apiFetch).mockResolvedValue({
      status: 'success',
      data: {
        items: [
          {
            id: 'rec-123',
            title: 'Sprint Sync Part 1',
            original_filename: 'part1.mp3',
            file_size_bytes: 1024,
            duration_seconds: 185,
            source_type: 'upload',
            status: 'completed',
            selected_template: 'meeting',
            output_language: 'en',
            created_at: makeTodayIso(9, 0),
            updated_at: makeTodayIso(9, 0),
          },
          {
            id: 'rec-456',
            title: 'Sprint Sync Part 2',
            original_filename: 'part2.mp3',
            file_size_bytes: 1024,
            duration_seconds: 90,
            source_type: 'upload',
            status: 'completed',
            selected_template: 'meeting',
            output_language: 'en',
            created_at: makeTodayIso(9, 30),
            updated_at: makeTodayIso(9, 30),
          },
          {
            id: 'rec-789',
            title: 'Sprint Sync Part 3',
            original_filename: 'part3.mp3',
            file_size_bytes: 1024,
            duration_seconds: 60,
            source_type: 'upload',
            status: 'completed',
            selected_template: 'meeting',
            output_language: 'en',
            created_at: makeTodayIso(10, 0),
            updated_at: makeTodayIso(10, 0),
          },
        ],
        pagination: { page: 1, limit: 50, total_items: 3, total_pages: 1 },
      },
    } as never);

    vi.mocked(useCalendarStore).mockReturnValue({
      connection: {
        connected: true,
        google_email: 'bayu@gmail.com',
        is_auto_record_enabled: true,
        lead_time_minutes: 2,
        status: 'connected',
      },
      events: multiRecordingEvents,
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
      addEventRecording: addEventRecordingMock,
      removeEventRecording: removeEventRecordingMock,
      clearError: clearErrorMock,
    } as never);

    render(<DashboardCalendarTemplate />);

    // Week view badge shows "2 rekaman" / "2 recordings"
    expect(screen.getByTestId('event-recordings-badge-evt-1')).toHaveTextContent(/2 (rekaman|recordings)/);
    expect(screen.queryByTestId('event-recordings-badge-evt-2')).not.toBeInTheDocument();

    // Month view badge also shows "2 rekaman" / "2 recordings"
    fireEvent.click(screen.getByTestId('view-month-btn'));
    expect(screen.getByTestId('event-recordings-badge-evt-1')).toHaveTextContent(/2 (rekaman|recordings)/);

    // Open modal for evt-1
    fireEvent.click(screen.getByTestId('calendar-event-evt-1'));

    const item1 = await screen.findByTestId('linked-recording-item-rec-123');
    const item2 = screen.getByTestId('linked-recording-item-rec-456');
    expect(item1).toHaveTextContent('Sprint Sync Part 1');
    expect(item1).toHaveTextContent('3m 05s');
    expect(item2).toHaveTextContent('Sprint Sync Part 2');
    expect(screen.getByTestId('open-transcript-link-rec-123')).toHaveAttribute('href', '/recordings/rec-123');
    expect(screen.getByTestId('open-transcript-link-rec-456')).toHaveAttribute('href', '/recordings/rec-456');

    // Add Recording picker is STILL available and filters out already-linked rec-123 & rec-456
    const select = screen.getByTestId('recording-select') as HTMLSelectElement;
    await waitFor(() => {
      const values = Array.from(select.options).map((o) => o.value);
      expect(values).toEqual(['', 'rec-789']);
    });

    fireEvent.change(select, { target: { value: 'rec-789' } });
    fireEvent.click(screen.getByTestId('link-recording-confirm-btn'));

    await waitFor(() => {
      expect(addEventRecordingMock).toHaveBeenCalledWith(
        'evt-1',
        expect.objectContaining({
          id: 'rec-789',
          title: 'Sprint Sync Part 3',
        })
      );
    });

    // Unlink 1 recording (rec-123)
    fireEvent.click(screen.getByTestId('unlink-recording-btn-rec-123'));
    await waitFor(() => {
      expect(removeEventRecordingMock).toHaveBeenCalledWith('evt-1', 'rec-123');
    });
  });

  it('auto-scrolls Week View to 08:00 (384px) on initial render and when returning from Month View', async () => {
    vi.mocked(useCalendarStore).mockReturnValue({
      connection: {
        connected: true,
        google_email: 'bayu@gmail.com',
        is_auto_record_enabled: true,
        lead_time_minutes: 2,
        status: 'connected',
      },
      events: mockEvents,
      totalEvents: 3,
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

    const scrollContainer = screen.getByTestId('calendar-week-scroll');
    expect(scrollContainer.className).toContain('max-h-[520px]');
    await waitFor(() => {
      expect(scrollContainer.scrollTop).toBe(384);
    });

    // Simulate user scrolling manually while staying in Week View
    scrollContainer.scrollTop = 100;
    fireEvent.click(screen.getByTestId('calendar-next-btn'));
    expect(screen.getByTestId('calendar-week-scroll').scrollTop).toBe(100);

    // Switch to Month View and back to Week View -> should re-scroll to 08:00 (384px)
    fireEvent.click(screen.getByTestId('view-month-btn'));
    expect(screen.queryByTestId('calendar-week-scroll')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('view-week-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('calendar-week-scroll').scrollTop).toBe(384);
    });
  });

  it('auto-scrolls Week View to 08:00 (384px) after authLoading resolves to an authenticated user', async () => {
    vi.mocked(useAuthStore).mockReturnValue({
      user: null,
      isInitialized: false,
      isLoading: true,
      fetchUser: fetchUserMock,
      logout: logoutMock,
      setUser: vi.fn(),
      reset: vi.fn(),
    });

    vi.mocked(useCalendarStore).mockReturnValue({
      connection: {
        connected: true,
        google_email: 'bayu@gmail.com',
        is_auto_record_enabled: true,
        lead_time_minutes: 2,
        status: 'connected',
      },
      events: mockEvents,
      totalEvents: 3,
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

    const { rerender } = render(<DashboardCalendarTemplate />);

    expect(screen.getByTestId('calendar-auth-loading')).toBeInTheDocument();
    expect(screen.queryByTestId('calendar-week-scroll')).not.toBeInTheDocument();

    vi.mocked(useAuthStore).mockReturnValue({
      user: mockUser as never,
      isInitialized: true,
      isLoading: false,
      fetchUser: fetchUserMock,
      logout: logoutMock,
      setUser: vi.fn(),
      reset: vi.fn(),
    });

    rerender(<DashboardCalendarTemplate />);

    await waitFor(() => {
      expect(screen.getByTestId('calendar-week-scroll').scrollTop).toBe(384);
    });
  });

  it('re-scrolls Week View to 08:00 (384px) if calendar-week-scroll unmounts during isInitialLoading and remounts', async () => {
    const baseCalendarState = {
      connection: {
        connected: true,
        google_email: 'user@example.com',
        is_auto_record_enabled: true,
        lead_time_minutes: 2,
        status: 'connected',
      },
      events: [] as typeof mockEvents,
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
    };

    vi.mocked(useCalendarStore).mockReturnValue(baseCalendarState as never);
    const { rerender } = render(<DashboardCalendarTemplate />);
    expect(screen.getByTestId('calendar-week-scroll').scrollTop).toBe(384);

    vi.mocked(useCalendarStore).mockReturnValue({
      ...baseCalendarState,
      isLoadingEvents: true,
    } as never);
    rerender(<DashboardCalendarTemplate />);
    expect(screen.queryByTestId('calendar-week-scroll')).not.toBeInTheDocument();

    vi.mocked(useCalendarStore).mockReturnValue({
      ...baseCalendarState,
      events: mockEvents,
      totalEvents: 3,
      isLoadingEvents: false,
    } as never);
    rerender(<DashboardCalendarTemplate />);

    await waitFor(() => {
      expect(screen.getByTestId('calendar-week-scroll').scrollTop).toBe(384);
    });
  });

  it('applies muted background only to non-working hours (< 8 or >= 17) in Week View', () => {
    vi.mocked(useCalendarStore).mockReturnValue({
      connection: {
        connected: true,
        google_email: 'bayu@gmail.com',
        is_auto_record_enabled: true,
        lead_time_minutes: 2,
        status: 'connected',
      },
      events: mockEvents,
      totalEvents: 3,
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

    const now = new Date();
    const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

    // Non-working hours: 07:00 and 17:00
    expect(screen.getByTestId('week-time-gutter-7').className).toContain('bg-muted/25');
    expect(screen.getByTestId(`week-hour-cell-${todayKey}-7`).className).toContain('bg-muted/25');
    expect(screen.getByTestId('week-time-gutter-17').className).toContain('bg-muted/25');
    expect(screen.getByTestId(`week-hour-cell-${todayKey}-17`).className).toContain('bg-muted/25');

    // Working hours: 08:00 and 16:00
    expect(screen.getByTestId('week-time-gutter-8').className).not.toContain('bg-muted/25');
    expect(screen.getByTestId(`week-hour-cell-${todayKey}-8`).className).not.toContain('bg-muted/25');
    expect(screen.getByTestId('week-time-gutter-16').className).not.toContain('bg-muted/25');
    expect(screen.getByTestId(`week-hour-cell-${todayKey}-16`).className).not.toContain('bg-muted/25');
  });
});
