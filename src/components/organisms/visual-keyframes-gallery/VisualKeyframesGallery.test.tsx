import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import {
  VisualKeyframesGallery,
  VideoKeyframeItem,
} from './VisualKeyframesGallery';

const LONG_OCR_TEXT =
  'Quarterly Revenue Breakdown Q1-Q4: Enterprise tier grew 48% YoY while self-serve ARR reached $2.4M with net dollar retention at 118% across all active cohorts in APAC.';

const mockKeyframes: VideoKeyframeItem[] = [
  {
    id: 'kf-2',
    timestamp_seconds: 125,
    timestamp_formatted: '02:05',
    s3_image_url: 'https://cdn.example.com/kf-2.jpg',
    cue_type: 'SCREEN_SHARE',
    title: 'Architecture Diagram Walkthrough',
    extracted_text: 'API Gateway -> Worker Queue -> GPU Inference',
    visual_summary: 'Presenter shares system architecture diagram on screen.',
    confidence: 0.94,
    sequence_order: 2,
  },
  {
    id: 'kf-1',
    timestamp_seconds: 30,
    timestamp_formatted: '00:30',
    s3_image_url: 'https://cdn.example.com/kf-1.jpg',
    cue_type: 'SLIDE',
    title: 'Q3 Revenue Slide',
    extracted_text: LONG_OCR_TEXT,
    visual_summary: 'Opening deck slide summarizing Q3 revenue metrics.',
    confidence: 0.98,
    sequence_order: 1,
  },
  {
    id: 'kf-3',
    timestamp_seconds: 210,
    timestamp_formatted: '03:30',
    s3_image_url: 'https://cdn.example.com/kf-3.jpg',
    cue_type: 'DEMO_ACTION',
    title: 'Live Deployment Trigger',
    extracted_text: 'kubectl rollout status deployment/api',
    visual_summary: 'Terminal demo showing zero-downtime rollout.',
    confidence: 0.89,
    sequence_order: 3,
  },
];

describe('VisualKeyframesGallery', () => {
  it('renders loading skeleton state when isLoading is true', () => {
    render(<VisualKeyframesGallery keyframes={[]} isLoading />);

    const skeleton = screen.getByTestId('visual-keyframes-loading');
    expect(skeleton).toBeInTheDocument();
    expect(skeleton).toHaveAttribute('aria-busy', 'true');
  });

  it('renders empty state when keyframes list is empty', () => {
    render(<VisualKeyframesGallery keyframes={[]} />);

    expect(screen.getByTestId('empty-keyframes-state')).toBeInTheDocument();
    expect(screen.getByText('Belum Ada Keyframe Visual')).toBeInTheDocument();
  });

  it('sorts keyframes chronologically by timestamp_seconds', () => {
    render(<VisualKeyframesGallery keyframes={mockKeyframes} />);

    const cards = screen.getAllByTestId(/keyframe-card-/);
    expect(cards).toHaveLength(3);
    expect(cards[0]).toHaveTextContent('Q3 Revenue Slide');
    expect(cards[1]).toHaveTextContent('Architecture Diagram Walkthrough');
    expect(cards[2]).toHaveTextContent('Live Deployment Trigger');
  });

  it('filters keyframes by cue type and search query', () => {
    render(<VisualKeyframesGallery keyframes={mockKeyframes} />);

    fireEvent.click(screen.getByTestId('cue-filter-SLIDE'));
    expect(screen.getAllByTestId(/keyframe-card-/)).toHaveLength(1);
    expect(screen.getByTestId('keyframe-card-kf-1')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('cue-filter-ALL'));
    expect(screen.getAllByTestId(/keyframe-card-/)).toHaveLength(3);

    const searchInput = screen.getByTestId('keyframes-search-input');
    fireEvent.change(searchInput, { target: { value: 'kubectl' } });
    expect(screen.getAllByTestId(/keyframe-card-/)).toHaveLength(1);
    expect(screen.getByTestId('keyframe-card-kf-3')).toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: 'non-existent-query-xyz' } });
    expect(screen.getByTestId('empty-filtered-keyframes-state')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('reset-keyframes-filters-btn'));
    expect(screen.getAllByTestId(/keyframe-card-/)).toHaveLength(3);
  });

  it('triggers onSeek with timestamp_seconds when timestamp pill is clicked', () => {
    const handleSeek = vi.fn();
    render(<VisualKeyframesGallery keyframes={mockKeyframes} onSeek={handleSeek} />);

    fireEvent.click(screen.getByTestId('keyframe-seek-btn-kf-2'));
    expect(handleSeek).toHaveBeenCalledWith(125);
  });

  it('opens accessible lightbox dialog on thumbnail click and allows seeking from lightbox', () => {
    const handleSeek = vi.fn();
    render(<VisualKeyframesGallery keyframes={mockKeyframes} onSeek={handleSeek} />);

    fireEvent.click(screen.getByTestId('keyframe-preview-trigger-kf-1'));

    const dialog = screen.getByTestId('keyframe-lightbox-dialog');
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveTextContent('Q3 Revenue Slide');
    expect(dialog).toHaveTextContent(LONG_OCR_TEXT);

    fireEvent.click(screen.getByTestId('lightbox-seek-btn'));
    expect(handleSeek).toHaveBeenCalledWith(30);
    expect(screen.queryByTestId('keyframe-lightbox-dialog')).not.toBeInTheDocument();
  });

  it('toggles long extracted OCR text expansion', () => {
    render(<VisualKeyframesGallery keyframes={mockKeyframes} />);

    const toggleBtn = screen.getByTestId('keyframe-toggle-ocr-kf-1');
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(toggleBtn);
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'true');
  });
});
