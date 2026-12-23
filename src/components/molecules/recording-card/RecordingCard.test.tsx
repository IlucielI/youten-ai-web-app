import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { RecordingCard, getStatusPillConfig } from './RecordingCard';
import { RecordingListItemDTO } from '@/server/dtos/recording.dto';
import { RecordingStatus } from '@/server/constants/recording.constant';
import { useLocaleStore } from '@/stores/locale.store';

describe('RecordingCard Component', () => {
  beforeEach(() => {
    useLocaleStore.setState({ locale: 'id' });
  });
  const mockRecording: RecordingListItemDTO = {
    id: 'rec-1234',
    title: 'Sprint Planning Meeting',
    original_filename: 'sprint_planning.mp3',
    file_size_bytes: 10485760, // 10MB
    duration_seconds: 1800, // 30 mins
    source_type: 'UPLOAD',
    status: RecordingStatus.COMPLETED,
    selected_template: 'DAILY_STANDUP',
    detected_language: 'id',
    output_language: 'id',
    created_at: '2026-10-06T10:00:00Z',
    updated_at: '2026-10-06T10:30:00Z',
  };

  it('renders recording title, template badge, and metadata correctly', () => {
    render(<RecordingCard recording={mockRecording} />);

    expect(screen.getByText('Sprint Planning Meeting')).toBeInTheDocument();
    expect(screen.getByText('sprint_planning.mp3')).toBeInTheDocument();
    expect(screen.getByText('Daily Standup')).toBeInTheDocument();
    expect(screen.getByText('30:00')).toBeInTheDocument();
    expect(screen.getByText('10.0 MB')).toBeInTheDocument();
    expect(screen.getByText('Selesai')).toBeInTheDocument();
  });

  it('renders folder badge when recording has folder_name', () => {
    render(<RecordingCard recording={{ ...mockRecording, folder_name: 'Engineering' }} />);
    expect(screen.getByText('Engineering')).toBeInTheDocument();
  });

  it('renders dash fallback when file_size_bytes is 0 or uncalculated', () => {
    render(<RecordingCard recording={{ ...mockRecording, file_size_bytes: 0 }} />);
    expect(screen.getByText('-')).toBeInTheDocument();
  });

  it('correctly maps various recording statuses to pill configs', () => {
    expect(getStatusPillConfig(RecordingStatus.COMPLETED).label).toBe('Selesai');
    expect(getStatusPillConfig(RecordingStatus.FAILED).label).toBe('Gagal');
    expect(getStatusPillConfig(RecordingStatus.QUEUED).label).toBe('Antrean');
    expect(getStatusPillConfig('TRANSCRIBING').label).toBe('Memproses');
  });

  it('invokes onShare and onDelete callbacks when actions are clicked', () => {
    const onShare = vi.fn();
    const onDelete = vi.fn();

    const { rerender } = render(
      <RecordingCard
        recording={mockRecording}
        onShare={onShare}
        onDelete={onDelete}
        open={true}
      />
    );

    // Click share
    const shareBtn = screen.getByText('Bagikan');
    fireEvent.click(shareBtn);
    expect(onShare).toHaveBeenCalledWith(mockRecording);

    // Re-render open and click delete
    rerender(
      <RecordingCard
        recording={mockRecording}
        onShare={onShare}
        onDelete={onDelete}
        open={true}
      />
    );
    const deleteBtn = screen.getByText(/hapus rekaman/i);
    fireEvent.click(deleteBtn);
    expect(onDelete).toHaveBeenCalledWith(mockRecording);
  });

  it('renders English metadata and actions when locale is en', () => {
    useLocaleStore.setState({ locale: 'en' });
    render(<RecordingCard recording={mockRecording} open={true} onShare={vi.fn()} onDelete={vi.fn()} />);

    expect(screen.getByText('Completed')).toBeInTheDocument();
    expect(screen.getByText('Share')).toBeInTheDocument();
    expect(screen.getByText('Delete recording')).toBeInTheDocument();
  });

  it('renders Document badge and links to /documents/[id] for DOCUMENT items', () => {
    render(
      <RecordingCard
        recording={{
          ...mockRecording,
          id: 'doc-42',
          item_type: 'DOCUMENT',
          original_filename: 'q4_report.pdf',
          duration_seconds: 0,
        }}
      />
    );

    expect(screen.getByTestId('recording-type-badge-doc-42')).toHaveTextContent('Dokumen');
    const titleLink = screen.getByText('Sprint Planning Meeting').closest('a');
    expect(titleLink).toHaveAttribute('href', '/documents/doc-42');
    expect(screen.queryByText('00:00')).not.toBeInTheDocument();
  });
});
