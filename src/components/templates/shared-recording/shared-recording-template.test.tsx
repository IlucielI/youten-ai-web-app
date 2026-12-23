import React, { useState } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SharedRecordingTemplate } from './shared-recording-template';
import { useSharedRecording } from '@/hooks/use-shared-recording';
import type { RecordingTabKey } from '@/components/molecules/recording-tabs';
import type { VideoKeyframeDTO } from '@/server/dtos/recording.dto';
import { ItemType } from '@/server/constants/recording.constant';

vi.mock('@/hooks/use-shared-recording', () => ({
  useSharedRecording: vi.fn(),
}));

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
vi.mock('@/components/molecules/theme-toggle', () => ({ ThemeToggle: () => null }));
vi.mock('@/components/molecules/language-switcher', () => ({ LanguageSwitcher: () => null }));
vi.mock('@/components/molecules/user-nav-dropdown', () => ({ UserNavDropdown: () => null }));

const mockKeyframes: VideoKeyframeDTO[] = [
  {
    id: 'kf-share-1',
    recording_id: 'rec-shared-1',
    timestamp_seconds: 75,
    timestamp_formatted: '01:15',
    s3_image_url: 'https://cdn.example.com/kf-share-1.jpg',
    cue_type: 'DEMO_ACTION',
    title: 'CLI Demo',
    extracted_text: 'npm run build',
    visual_summary: 'Terminal showing build output.',
    confidence: 0.92,
    sequence_order: 1,
    created_at: '2026-01-01T00:00:00Z',
  },
];

describe('SharedRecordingTemplate visuals integration', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders keyframesCount badge on visuals tab, shows VisualKeyframesGallery, and triggers seek on click', () => {
    const seekMock = vi.fn();

    vi.mocked(useSharedRecording).mockImplementation(() => {
      const [activeTab, setActiveTab] = useState<RecordingTabKey>('summary');
      return {
        token: 'tok-abc',
        recording: {
          id: 'rec-shared-1',
          title: 'Shared Demo',
          selected_template: 'GENERAL',
          duration_seconds: 200,
          created_at: '2026-01-01T00:00:00Z',
          segments: [],
          chapters: [],
          highlights: [],
        },
        isLoading: false,
        errorMessage: null,
        keyframes: mockKeyframes,
        isKeyframesLoading: false,
        currentUser: null,
        handleLogout: vi.fn(),
        activeTab,
        setActiveTab,
        isExportOpen: false,
        setIsExportOpen: vi.fn(),
        isChatOpen: false,
        setIsChatOpen: vi.fn(),
        transcriptSearch: '',
        setTranscriptSearch: vi.fn(),
        summaryData: null,
        filteredSegments: [],
        speakerLabels: {},
        currentTime: 0,
        seek: seekMock,
        handleExport: vi.fn(),
        handleSendMessage: vi.fn(),
        handleAskAiFromTranscript: vi.fn(),
        t: (key: string) => key,
      } as unknown as ReturnType<typeof useSharedRecording>;
    });

    render(<SharedRecordingTemplate token="tok-abc" />);

    const visualsTrigger = screen.getByTestId('tab-trigger-visuals');
    expect(visualsTrigger).toHaveTextContent('(1)');

    fireEvent.click(visualsTrigger);

    expect(screen.getByTestId('visuals-tab-content')).toBeInTheDocument();
    expect(screen.getByTestId('keyframe-card-kf-share-1')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('keyframe-seek-btn-kf-share-1'));
    expect(seekMock).toHaveBeenCalledWith(75);
  });

  it('adapts UI for shared DOCUMENT items: hides AudioPlayer and recording tabs, renders DocumentTextViewer', () => {
    vi.mocked(useSharedRecording).mockImplementation(() => {
      const [activeTab, setActiveTab] = useState<RecordingTabKey | 'extracted_text'>('summary');
      return {
        token: 'tok-doc',
        recording: {
          id: 'doc-shared-1',
          title: 'Shared Architecture PDF',
          selected_template: 'GENERAL',
          item_type: ItemType.DOCUMENT,
          mime_type: 'application/pdf',
          duration_seconds: 0,
          created_at: '2026-01-01T00:00:00Z',
          segments: [
            {
              id: 'doc-seg-1',
              speaker_label: 'Page 1',
              speaker_name: 'Page 1',
              start_time: 0,
              end_time: 0,
              text: 'Document executive overview content.',
              sequence_order: 1,
            },
          ],
          chapters: [],
          highlights: [],
        },
        isLoading: false,
        errorMessage: null,
        keyframes: [],
        isKeyframesLoading: false,
        currentUser: null,
        handleLogout: vi.fn(),
        activeTab,
        setActiveTab,
        isExportOpen: false,
        setIsExportOpen: vi.fn(),
        isChatOpen: false,
        setIsChatOpen: vi.fn(),
        transcriptSearch: '',
        setTranscriptSearch: vi.fn(),
        summaryData: {
          id: 'sum-doc-1',
          version: 1,
          template_category: 'GENERAL',
          markdown_content: '## Summary',
          structured_data: {},
          is_active: true,
          created_at: '2026-01-01T00:00:00Z',
        },
        filteredSegments: [],
        speakerLabels: {},
        currentTime: 0,
        seek: vi.fn(),
        handleExport: vi.fn(),
        handleSendMessage: vi.fn(),
        handleAskAiFromTranscript: vi.fn(),
        t: (key: string) => key,
      } as unknown as ReturnType<typeof useSharedRecording>;
    });

    render(<SharedRecordingTemplate token="tok-doc" />);

    expect(screen.queryByTestId('mock-audio-player')).not.toBeInTheDocument();
    expect(screen.queryByTestId('recording-tabs-list')).not.toBeInTheDocument();
    expect(screen.getByTestId('shared-document-tabs-list')).toBeInTheDocument();
    expect(screen.getByTestId('mock-summary-viewer')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('tab-trigger-extracted-text'));
    expect(screen.getByTestId('shared-document-extracted-text-tab-content')).toBeInTheDocument();
    expect(screen.getByTestId('document-section-card-doc-seg-1')).toBeInTheDocument();
  });
});
