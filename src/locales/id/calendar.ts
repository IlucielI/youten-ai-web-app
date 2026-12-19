export const idCalendar = {
  header: {
    badge: 'Kalender',
    title: 'Jadwal Meeting',
    subtitle: 'Pantau jadwal rapat dari Google Calendar dan kelola perekaman otomatis.',
    syncNow: 'Sinkronkan Sekarang',
    syncing: 'Menyinkronkan...',
    manageSettings: 'Pengaturan Integrasi',
    connectedAs: 'Terhubung sebagai',
    lastSynced: 'Terakhir disinkronkan',
  },
  loading: {
    verifyingSession: 'Memverifikasi sesi Anda...',
    loadingCalendar: 'Memuat jadwal kalender...',
  },
  notConnected: {
    title: 'Google Calendar Belum Terhubung',
    description:
      'Hubungkan akun Google Calendar Anda untuk melihat jadwal Google Meet, Zoom, dan Microsoft Teams serta bergabung ke rapat langsung dari satu tempat.',
    cta: 'Hubungkan Google Calendar',
  },
  emptyEvents: {
    title: 'Tidak Ada Rapat Mendatang',
    description:
      'Belum ada jadwal rapat yang ditemukan. Klik Sinkronkan Sekarang untuk mengambil jadwal terbaru dari Google Calendar Anda.',
  },
  event: {
    joinMeeting: 'Gabung Rapat',
    autoRecord: 'Rekam Otomatis',
    comingSoon: 'Segera Hadir',
    comingSoonHint: 'Bot perekam otomatis untuk platform ini sedang dalam pengembangan.',
    attendeesCount: '{count} peserta',
    organizer: 'Penyelenggara: {email}',
    platform: {
      google_meet: 'Google Meet',
      zoom: 'Zoom',
      ms_teams: 'MS Teams',
      discord: 'Discord',
      none: 'Lainnya',
    },
  },
  toolbar: {
    today: 'Hari Ini',
    previous: 'Sebelumnya',
    next: 'Berikutnya',
    week: 'Minggu',
    month: 'Bulan',
  },
  modal: {
    description: 'Deskripsi',
    linkedRecordingFallback: 'Rekaman Terhubung',
    openTranscript: 'Buka Transkrip & Ringkasan',
    unlinkRecording: 'Lepaskan',
    unlinking: 'Melepaskan...',
    linkExistingTitle: 'Tautkan Rekaman yang Ada',
    searchRecordingsPlaceholder: 'Cari rekaman...',
    selectRecordingPlaceholder: 'Pilih rekaman...',
    loadingRecordings: 'Memuat rekaman...',
    noRecordingsFound: 'Tidak ada rekaman ditemukan',
    linkRecordingBtn: 'Tautkan Rekaman',
    linking: 'Menautkan...',
    recordForMeeting: 'Rekam / Unggah untuk Rapat',
    close: 'Tutup',
  },
  card: {
    comingSoonBadge: 'Segera Hadir',
    comingSoonNote:
      'Bot perekam otomatis untuk Google Meet, Zoom, dan MS Teams sedang dalam pengembangan. Sinkronisasi jadwal kalender tetap aktif.',
  },
  toast: {
    syncSuccess: 'Jadwal kalender berhasil disinkronkan.',
    syncError: 'Gagal menyinkronkan kalender.',
    autoRecordEnabled: 'Rekam otomatis diaktifkan.',
    autoRecordDisabled: 'Rekam otomatis dinonaktifkan.',
    autoRecordError: 'Gagal memperbarui rekam otomatis.',
  },
};
