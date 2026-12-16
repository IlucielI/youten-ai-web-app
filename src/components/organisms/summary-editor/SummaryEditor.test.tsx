import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { SummaryEditor } from './SummaryEditor';
import type { SummaryData } from '@/components/organisms/summary-viewer';

describe('SummaryEditor Organism', () => {
  const momSimpleSummary: SummaryData = {
    id: 'sum-1',
    version: 1,
    template_category: 'MOM_SIMPLE',
    is_active: true,
    structured_data: {
      meeting_title: 'Weekly Sync',
      meeting_date: '2026-12-16',
      agenda: 'Review Q4 targets',
      topics: [
        {
          topic_title: 'Backend API',
          notes: ['Migration completed'],
          next_actions: [{ pic: 'Bayu', action: 'Deploy to staging', target: 'Friday' }],
        },
      ],
    },
    markdown_content: '# Weekly Sync',
  };

  it('renders MOM_SIMPLE form and submits edited fields, topics, notes, and actions', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    const onCancel = vi.fn();

    render(<SummaryEditor summary={momSimpleSummary} onSave={onSave} onCancel={onCancel} />);

    expect(screen.getByTestId('mom-simple-editor-form')).toBeInTheDocument();

    fireEvent.change(screen.getByTestId('mom-simple-meeting-title-input'), {
      target: { value: 'Weekly Sync Updated' },
    });
    fireEvent.change(screen.getByTestId('topic-0-note-input-0'), {
      target: { value: 'Migration verified' },
    });
    fireEvent.click(screen.getByTestId('add-topic-btn'));
    fireEvent.change(screen.getByTestId('topic-title-input-1'), {
      target: { value: 'Frontend UI' },
    });

    fireEvent.click(screen.getByTestId('summary-editor-save-btn'));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledTimes(1);
    });

    const payload = onSave.mock.calls[0][0];
    expect(payload.structured_data.meeting_title).toBe('Weekly Sync Updated');
    expect(payload.structured_data.topics).toHaveLength(2);
    expect(payload.structured_data.topics[0].notes).toEqual(['Migration verified']);
    expect(payload.structured_data.topics[1].topic_title).toBe('Frontend UI');
  });

  it('renders structured field editor for non-MOM_SIMPLE templates and saves changes', async () => {
    const techSummary: SummaryData = {
      id: 'sum-2',
      version: 2,
      template_category: 'TECH_REVIEW',
      is_active: true,
      structured_data: {
        system_overview: 'Microservices architecture',
        key_risks: ['Single point of failure'],
        action_items: [{ owner: 'Alice', task: 'Add circuit breaker' }],
      },
    };
    const onSave = vi.fn().mockResolvedValue(undefined);

    render(<SummaryEditor summary={techSummary} onSave={onSave} onCancel={vi.fn()} />);

    expect(screen.getByTestId('structured-fields-editor')).toBeInTheDocument();

    fireEvent.change(screen.getByTestId('field-input-system_overview'), {
      target: { value: 'Event-driven microservices' },
    });

    fireEvent.click(screen.getByTestId('add-array-item-key_risks'));
    fireEvent.change(screen.getByTestId('array-item-input-key_risks-1'), {
      target: { value: 'Queue lag' },
    });

    fireEvent.change(screen.getByTestId('field-input-action_items.0.owner'), {
      target: { value: 'Bob' },
    });

    fireEvent.click(screen.getByTestId('summary-editor-save-btn'));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledTimes(1);
    });

    expect(onSave.mock.calls[0][0].structured_data).toEqual({
      system_overview: 'Event-driven microservices',
      key_risks: ['Single point of failure', 'Queue lag'],
      action_items: [{ owner: 'Bob', task: 'Add circuit breaker' }],
    });
  });

  it('calls onCancel when Cancel button is clicked', () => {
    const onCancel = vi.fn();
    render(<SummaryEditor summary={momSimpleSummary} onSave={vi.fn()} onCancel={onCancel} />);

    fireEvent.click(screen.getByTestId('summary-editor-cancel-btn'));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('disables buttons and shows loading state when isSaving is true', () => {
    render(
      <SummaryEditor
        summary={momSimpleSummary}
        onSave={vi.fn()}
        onCancel={vi.fn()}
        isSaving={true}
      />
    );

    expect(screen.getByTestId('summary-editor-save-btn')).toBeDisabled();
    expect(screen.getByTestId('summary-editor-cancel-btn')).toBeDisabled();
    expect(screen.getByTestId('mom-simple-meeting-title-input')).toBeDisabled();
  });

  it('blocks save and shows error when JSON fallback field has invalid JSON', () => {
    const complexSummary: SummaryData = {
      id: 'sum-3',
      version: 1,
      template_category: 'GENERAL',
      structured_data: {
        title: 'General Note',
        nested_matrix: {
          level1: {
            level2: {
              deep: 'value',
            },
          },
        },
      },
    };
    const onSave = vi.fn();

    render(<SummaryEditor summary={complexSummary} onSave={onSave} onCancel={vi.fn()} />);

    const jsonField = screen.getByTestId('json-field-nested_matrix.level1.level2');
    fireEvent.change(jsonField, { target: { value: '{invalid json' } });
    fireEvent.click(screen.getByTestId('summary-editor-save-btn'));

    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByText(/Format JSON tidak valid/i)).toBeInTheDocument();
  });
});
