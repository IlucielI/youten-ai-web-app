import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { LegalDocumentTemplate } from './legal-document-template';
import type { LegalDocumentDTO } from '@/server/dtos/legal.dto';

const sampleDoc: LegalDocumentDTO = {
  id: 'doc-123',
  doc_type: 'privacy_policy',
  title: 'Privacy Policy',
  content_markdown: '## Data Protection\n\nWe encrypt **OAuth tokens** at rest.',
  version: '2.1.0',
  is_published: true,
  updated_at: '2026-06-15T10:30:00Z',
};

describe('LegalDocumentTemplate', () => {
  it('renders document title, version badge, updated date, and markdown content', () => {
    render(<LegalDocumentTemplate document={sampleDoc} />);

    expect(screen.getByTestId('legal-document-page')).toBeInTheDocument();
    expect(screen.getByTestId('legal-document-title')).toHaveTextContent('Privacy Policy');
    expect(screen.getByTestId('legal-version-badge')).toHaveTextContent('v2.1.0');
    expect(screen.getByTestId('legal-updated-badge')).toHaveTextContent(/Updated/i);

    const content = screen.getByTestId('legal-document-content');
    expect(content).toHaveTextContent('Data Protection');
    expect(content).toHaveTextContent('We encrypt OAuth tokens at rest.');
  });

  it('renders global footer with legal navigation links', () => {
    render(<LegalDocumentTemplate document={sampleDoc} />);

    expect(screen.getByTestId('app-footer')).toBeInTheDocument();
    expect(screen.getByTestId('footer-privacy-link')).toHaveAttribute('href', '/privacy');
    expect(screen.getByTestId('footer-terms-link')).toHaveAttribute('href', '/terms');
  });
});
