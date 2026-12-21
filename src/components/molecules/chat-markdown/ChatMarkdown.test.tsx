import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ChatMarkdown, linkifyTimestamps, safeUrlTransform } from './ChatMarkdown';

describe('ChatMarkdown', () => {
  it('renders headings, bold text, bullet lists, numbered lists, and GFM tables', () => {
    const markdown = [
      '## 📋 Rapat: "test"',
      '',
      'Rapat membahas **wawancara kerja**.',
      '',
      '- **Pembukaan**: detail [Meeting: "test", 03:28].',
      '',
      '1. Pertanyaan lanjutan',
      '',
      '| Kolom A | Kolom B |',
      '| --- | --- |',
      '| Nilai 1 | Nilai 2 |',
    ].join('\n');

    render(<ChatMarkdown content={markdown} />);

    expect(screen.getByRole('heading', { level: 2, name: /Rapat: "test"/i })).toBeInTheDocument();
    expect(screen.getByText('wawancara kerja').tagName).toBe('STRONG');
    expect(screen.getByText('Pembukaan').tagName).toBe('STRONG');
    expect(screen.getByText('Pertanyaan lanjutan').closest('ol')).toBeInTheDocument();
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByText('Nilai 1')).toBeInTheDocument();
  });

  it('renders clickable timestamp badges only when enableTimestampBadges is true', () => {
    const onSeek = vi.fn();
    const content = 'Dibahas pada [01:30].';

    const { rerender } = render(<ChatMarkdown content={content} onSeek={onSeek} />);
    expect(screen.queryByTestId('citation-badge')).toBeNull();

    rerender(<ChatMarkdown content={content} onSeek={onSeek} enableTimestampBadges />);
    const badge = screen.getByTestId('citation-badge');
    fireEvent.click(badge);
    expect(onSeek).toHaveBeenCalledWith(90);
  });

  it('preserves code blocks when linkifying timestamps and blocks unsafe URLs', () => {
    expect(linkifyTimestamps('`[01:00]` and [02:00]')).toContain('`[01:00]`');
    expect(safeUrlTransform('javascript:alert(1)')).toBe('');
    expect(safeUrlTransform('https://example.com')).toBe('https://example.com');
    expect(safeUrlTransform('timestamp:01:00')).toBe('timestamp:01:00');
  });
});

