import { idCalendar } from '../id/calendar';

export const enCalendar: typeof idCalendar = {
  header: {
    badge: 'Calendar',
    title: 'Upcoming Meetings',
    subtitle: 'View your synced Google Calendar meetings and manage automatic recording.',
    syncNow: 'Sync Now',
    syncing: 'Syncing...',
    manageSettings: 'Integration Settings',
    connectedAs: 'Connected as',
    lastSynced: 'Last synced',
  },
  loading: {
    verifyingSession: 'Verifying your session...',
    loadingCalendar: 'Loading calendar schedule...',
  },
  notConnected: {
    title: 'Google Calendar Not Connected',
    description:
      'Connect your Google Calendar account to view upcoming Google Meet, Zoom, and Microsoft Teams meetings and join calls directly from one place.',
    cta: 'Connect Google Calendar',
  },
  emptyEvents: {
    title: 'No Upcoming Meetings',
    description:
      'No upcoming meetings found. Click Sync Now to fetch the latest schedule from your Google Calendar.',
  },
  event: {
    joinMeeting: 'Join Meeting',
    autoRecord: 'Auto-Record',
    comingSoon: 'Coming Soon',
    comingSoonHint: 'Automatic recording bot for this platform is coming soon.',
    attendeesCount: '{count} attendees',
    organizer: 'Organizer: {email}',
    recordingSingular: '{count} recording',
    recordingsCount: '{count} recordings',
    platform: {
      google_meet: 'Google Meet',
      zoom: 'Zoom',
      ms_teams: 'MS Teams',
      discord: 'Discord',
      none: 'Other',
    },
  },
  toolbar: {
    today: 'Today',
    previous: 'Previous',
    next: 'Next',
    week: 'Week',
    month: 'Month',
  },
  modal: {
    description: 'Description',
    linkedRecordingsTitle: 'Linked Recordings',
    linkedRecordingFallback: 'Linked Recording',
    openTranscript: 'Open Transcript & Summary',
    unlinkRecording: 'Unlink',
    unlinking: 'Unlinking...',
    addRecording: 'Add Recording',
    linkExistingTitle: 'Link Existing Recording',
    searchRecordingsPlaceholder: 'Search recordings...',
    selectRecordingPlaceholder: 'Select a recording...',
    loadingRecordings: 'Loading recordings...',
    noRecordingsFound: 'No recordings found',
    linkRecordingBtn: 'Link Recording',
    linking: 'Linking...',
    recordForMeeting: 'Record / Upload for Meeting',
    close: 'Close',
  },
  card: {
    comingSoonBadge: 'Coming Soon',
    comingSoonNote:
      'Automatic bot joining for Google Meet, Zoom, and MS Teams is coming soon. Calendar event syncing remains active.',
  },
  toast: {
    syncSuccess: 'Calendar events synchronized successfully.',
    syncError: 'Failed to synchronize calendar.',
    autoRecordEnabled: 'Auto-record enabled.',
    autoRecordDisabled: 'Auto-record disabled.',
    autoRecordError: 'Failed to update auto-record setting.',
    linkSuccess: 'Recording linked to calendar event.',
    linkError: 'Failed to link recording to calendar event.',
    unlinkSuccess: 'Recording unlinked from calendar event.',
    unlinkError: 'Failed to unlink recording from calendar event.',
  },
};
