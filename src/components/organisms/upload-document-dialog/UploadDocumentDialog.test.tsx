import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { UploadDocumentDialog } from './UploadDocumentDialog';
import * as documentsApi from '@/lib/documents-api';
import { ItemType } from '@/server/constants/recording.constant';

const mockPush = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock('@/hooks', () => ({
  useTemplates: () => ({
    templates: [
      { key: 'GENERAL', label: 'Executive Brief', description: 'General brief' },
      { key: 'TECH_REVIEW', label: 'Tech Architecture', description: 'Tech review' },
    ],
  }),
}));

describe('UploadDocumentDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('displays active folder name or Root fallback', () => {
    const { rerender } = render(
      <UploadDocumentDialog
        open={true}
        onOpenChange={vi.fn()}
        activeFolder={{ id: 'fld-1', name: 'Engineering' }}
      />
    );
    expect(screen.getByTestId('upload-document-target-folder')).toHaveTextContent('Engineering');

    rerender(
      <UploadDocumentDialog open={true} onOpenChange={vi.fn()} activeFolder={null} />
    );
    expect(screen.getByTestId('upload-document-target-folder')).toHaveTextContent('Root');
  });

  it('rejects unsupported file extensions and oversized files (>20MB)', () => {
    render(<UploadDocumentDialog open={true} onOpenChange={vi.fn()} />);

    const input = screen.getByTestId('document-file-input') as HTMLInputElement;

    const badFile = new File(['audio'], 'meeting.mp3', { type: 'audio/mpeg' });
    fireEvent.change(input, { target: { files: [badFile] } });
    expect(screen.getByTestId('document-upload-error')).toBeInTheDocument();

    const hugeFile = new File(['x'], 'large.pdf', { type: 'application/pdf' });
    Object.defineProperty(hugeFile, 'size', { value: 21 * 1024 * 1024 });
    fireEvent.change(input, { target: { files: [hugeFile] } });
    expect(screen.getByTestId('document-upload-error')).toBeInTheDocument();
  });

  it('uploads valid document, closes dialog, and redirects to /documents/[id]/processing', async () => {
    const onOpenChange = vi.fn();
    const uploadSpy = vi.spyOn(documentsApi, 'uploadDocument').mockResolvedValue({
      id: 'doc-99',
      title: 'Architecture Spec',
      original_filename: 'arch.pdf',
      item_type: ItemType.DOCUMENT,
      file_size_bytes: 1024,
      status: 'QUEUED',
      selected_template: 'GENERAL',
      output_language: 'auto',
      is_guest: false,
      created_at: '2026-12-24T00:00:00Z',
    });

    render(
      <UploadDocumentDialog
        open={true}
        onOpenChange={onOpenChange}
        activeFolder={{ id: 'fld-1', name: 'Engineering' }}
      />
    );

    const input = screen.getByTestId('document-file-input') as HTMLInputElement;
    const pdfFile = new File(['%PDF-1.4'], 'arch.pdf', { type: 'application/pdf' });
    fireEvent.change(input, { target: { files: [pdfFile] } });

    expect(screen.getByTestId('document-title-input')).toHaveValue('arch');

    fireEvent.click(screen.getByTestId('submit-document-upload-btn'));

    await waitFor(() => {
      expect(uploadSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          file: pdfFile,
          folder_id: 'fld-1',
          title: 'arch',
        })
      );
      expect(onOpenChange).toHaveBeenCalledWith(false);
      expect(mockPush).toHaveBeenCalledWith('/documents/doc-99/processing');
    });
  });
});
