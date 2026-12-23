import React, { useState } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { RecordingDetailTemplate } from './recording-detail-template';
import { useRecordingDetail } from '@/hooks/use-recording-detail';
import { usePlayerStore } from '@/stores/player.store';
import type { RecordingTabKey } from '@/components/molecules/recording-tabs';
import type { VideoKeyframeDTO } from '@/server/dtos/recording.dto';

vi.mock('@/hooks/use-recording-detail', () => ({
  useRecordingDetail: vi.fn(),
}));

vi.mock('@/hooks/use-recording-chat-stream', () => ({
  useRecordingChatStream: () => ({
    isChatOpen: false,
    setIsChatOpen: vi.fn(),
    toggleChat: vi.fn(),
    sendMessage: vi.fn(),
  }),
}));

vi.mock('@/components/organisms/navbar', () => ({ Navbar: () => <div data-testid="mock-navbar" /> }));
vi.mock('@/components/organisms/footer', () => ({ Footer: () => <div data-testid="mock-footer" /> }));
vi.mock('@/components/organisms/recording-header', () => ({
  RecordingHeader: () => <div data-testid="mock-recording-header" />,
}));
vi.mock('@/components/organisms/audio-player', () => ({
  AudioPlayer: () => <div data-testid="mock-audio-player" />,
}));
vi.mock('@/components/organisms/summary-viewer', () => ({
  SummaryViewer: () => <div data-testid="mock-summary-viewer" />,
}));
vi.mock('@/components/organisms/transcript-canvas', () => ({
  TranscriptCanvas: () => <div data-testid="mock-transcript-canvas" />,
}));
vi.mock('@/components/organisms/chapters-list', () => ({
  ChapterList: () => <div data-testid="mock-chapters-list" />,
}));
vi.mock('@/components/organisms/highlights-grid', () => ({
  HighlightsGrid: () => <div data-testid="mock-highlights-grid" />,
}));
vi.mock('@/components/organisms/analytics-cards', () => ({
  AnalyticsCards: () => <div data-testid="mock-analytics-cards" />,
}));
vi.mock('@/components/organisms/chat-panel', () => ({
  ChatPanel: () => <div data-testid="mock-chat-panel" />,
}));
vi.mock('@/components/organisms/context-files-panel', () => ({
  ContextFilesPanel: ({ recordingId }: { recordingId: string }) => (
    <div data-testid="mock-context-files-panel">{recordingId}</div>
  ),
}));
vi.mock('@/lib/documents-api', () => ({
  listRecordingAttachments: vi.fn().mockResolvedValue([]),
}));
vi.mock('@/components/organisms/regenerate-modal', () => ({
  RegenerateModal: () => null,
}));
vi.mock('@/components/organisms/comment-drawer', () => ({
  CommentDrawer: () => null,
}));
vi.mock('@/components/molecules/share-dialog', () => ({
  ShareDialog: () => null,
}));
vi.mock('@/components/molecules/speaker-rename-dialog', () => ({
  SpeakerRenameDialog: () => null,
}));
vi.mock('@/components/molecules/guest-warning-banner', () => ({
  GuestWarningBanner: () => null,
}));

const mockKeyframes: VideoKeyframeDTO[] = [
  {
    id: 'kf-detail-1',
    recording_id: 'rec-1',
    timestamp_seconds: 125,
    timestamp_formatted: '02:05',
    s3_image_url: 'https://cdn.example.com/kf-detail-1.jpg',
    cue_type: 'SLIDE',
    title: 'Roadmap Slide',
    extracted_text: 'Q4 Milestones',
    visual_summary: 'Key product milestones for Q4.',
    confidence: 0.95,
    sequence_order: 1,
    created_at: '2026-01-01T00:00:00Z',
  },
];

describe('RecordingDetailTemplate visuals integration', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders keyframesCount badge on visuals tab, shows VisualKeyframesGallery, and wires onSeek to player store', () => {
    const seekMock = vi.fn();
    usePlayerStore.setState({ seek: seekMock, currentTime: 0 });

    vi.mocked(useRecordingDetail).mockImplementation(() => {
      const [activeTab, setActiveTab] = useState<RecordingTabKey>('summary');
      return {
        recording: {
          id: 'rec-1',
          title: 'Product Review',
          status: 'COMPLETED',
          selected_template: 'GENERAL',
          duration_seconds: 300,
          created_at: '2026-01-01T00:00:00Z',
          segments: [],
          chapters: [],
          highlights: [],
          is_guest: false,
        },
        isLoading: false,
        errorMessage: null,
        activeTab,
        setActiveTab,
        speakerLabels: {},
        renameSpeakerId: null,
        setRenameSpeakerId: vi.fn(),
        handleSaveSpeakerLabel: vi.fn(),
        allSummaries: [],
        summaryVersions: [],
        selectedVersionId: '',
        activeSummaryData: null,
        isActivatingVersion: false,
        isRegenerateOpen: false,
        setIsRegenerateOpen: vi.fn(),
        isRegenerating: false,
        handleSelectVersion: vi.fn(),
        handleActivateVersion: vi.fn(),
        handleRegenerate: vi.fn(),
        isShareOpen: false,
        setIsShareOpen: vi.fn(),
        isShared: false,
        shareToken: null,
        handleToggleShare: vi.fn(),
        isExportOpen: false,
        setIsExportOpen: vi.fn(),
        handleExport: vi.fn(),
        isLoggedIn: true,
        isClaiming: false,
        handleManualClaim: vi.fn(),
        canExportPdf: false,
        comments: [],
        keyframes: mockKeyframes,
        isKeyframesLoading: false,
        isCommentDrawerOpen: false,
        setIsCommentDrawerOpen: vi.fn(),
        selectedCommentSegment: null,
        setSelectedCommentSegment: vi.fn(),
        handleCreateComment: vi.fn(),
        handleReplyComment: vi.fn(),
        handleSaveSegmentText: vi.fn(),
      } as unknown as ReturnType<typeof useRecordingDetail>;
    });

    render(<RecordingDetailTemplate recordingId="rec-1" />);

    const visualsTrigger = screen.getByTestId('tab-trigger-visuals');
    expect(visualsTrigger).toHaveTextContent('(1)');

    fireEvent.click(visualsTrigger);

    expect(screen.getByTestId('visuals-tab-content')).toBeInTheDocument();
    expect(screen.getByTestId('keyframe-card-kf-detail-1')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('keyframe-seek-btn-kf-detail-1'));
    expect(seekMock).toHaveBeenCalledWith(125);

    fireEvent.click(screen.getByTestId('tab-trigger-context'));
    expect(screen.getByTestId('context-tab-content')).toBeInTheDocument();
    expect(screen.getByTestId('mock-context-files-panel')).toHaveTextContent('rec-1');
  });
});
