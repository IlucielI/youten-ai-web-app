import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { toast } from 'sonner';
import { ContextFilesPanel } from './ContextFilesPanel';
import * as documentsApi from '@/lib/documents-api';
import { useWorkspaceStore } from '@/stores/workspace.store';
import type { RecordingAttachmentItem } from '@/server/dtos/document.dto';

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock('@/lib/documents-api', () => ({
  listRecordingAttachments: vi.fn(),
  attachNewDocument: vi.fn(),
  linkExistingDocument: vi.fn(),
  detachDocument: vi.fn(),
  getDocumentDownloadUrl: vi.fn(),
  listRecordings: vi.fn(),
}));

const completedAttachment: RecordingAttachmentItem = {
  id: 'att-1',
  document_id: 'doc-1',
  title: 'Q4 Product Brief',
  original_filename: 'q4_brief.pdf',
  mime_type: 'application/pdf',
  file_size_bytes: 2 * 1024 * 1024,
  status: 'COMPLETED',
  created_at: '2026-10-01T00:00:00Z',
};

describe('ContextFilesPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useWorkspaceStore.setState({ activeWorkspace: null });
    vi.mocked(documentsApi.listRecordingAttachments).mockResolvedValue([]);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders authenticated attachments, links to /documents/[id], downloads, and detaches', async () => {
    const onAttachmentsChange = vi.fn();
    vi.mocked(documentsApi.listRecordingAttachments).mockResolvedValue([completedAttachment]);
    vi.mocked(documentsApi.getDocumentDownloadUrl).mockResolvedValue({
      download_url: 'https://cdn.example.com/q4_brief.pdf',
      filename: 'q4_brief.pdf',
    });
    vi.mocked(documentsApi.detachDocument).mockResolvedValue();
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);

    render(
      <ContextFilesPanel
        recordingId="rec-1"
        isGuest={false}
        onAttachmentsChange={onAttachmentsChange}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('context-file-item-doc-1')).toBeInTheDocument();
    });

    expect(screen.getByTestId('context-file-link-doc-1')).toHaveAttribute('href', '/documents/doc-1');
    expect(screen.getByTestId('context-file-status-doc-1')).toHaveTextContent('COMPLETED');
    expect(screen.getByTestId('context-file-size-doc-1')).toHaveTextContent('2.0 MB');
    expect(screen.getByTestId('auth-folder-note')).toBeInTheDocument();
    expect(onAttachmentsChange).toHaveBeenCalledWith([completedAttachment]);

    // Download
    fireEvent.click(screen.getByTestId('download-context-file-btn-doc-1'));
    await waitFor(() => {
      expect(documentsApi.getDocumentDownloadUrl).toHaveBeenCalledWith('doc-1', undefined);
      expect(openSpy).toHaveBeenCalledWith(
        'https://cdn.example.com/q4_brief.pdf',
        '_blank',
        'noopener,noreferrer'
      );
    });

    // Detach
    fireEvent.click(screen.getByTestId('detach-context-file-btn-doc-1'));
    await waitFor(() => {
      expect(documentsApi.detachDocument).toHaveBeenCalledWith('rec-1', 'doc-1', undefined);
      expect(screen.getByTestId('context-files-empty')).toBeInTheDocument();
    });
  });

  it('uploads a new context document for authenticated user and rejects oversized files (>20MB)', async () => {
    const uploadedDoc: RecordingAttachmentItem = {
      id: 'att-2',
      document_id: 'doc-2',
      title: 'notes.md',
      original_filename: 'notes.md',
      file_size_bytes: 1024,
      status: 'EXTRACTING',
    };
    vi.mocked(documentsApi.attachNewDocument).mockResolvedValue(uploadedDoc);

    render(<ContextFilesPanel recordingId="rec-1" isGuest={false} />);

    await waitFor(() => {
      expect(screen.getByTestId('context-files-empty')).toBeInTheDocument();
    });

    const fileInput = screen.getByTestId('context-file-input') as HTMLInputElement;

    // Oversized file (>20 MB)
    const bigFile = new File(['x'], 'huge.pdf', { type: 'application/pdf' });
    Object.defineProperty(bigFile, 'size', { value: 21 * 1024 * 1024 });
    fireEvent.change(fileInput, { target: { files: [bigFile] } });
    expect(toast.error).toHaveBeenCalled();
    expect(documentsApi.attachNewDocument).not.toHaveBeenCalled();

    // Valid .md file
    const validFile = new File(['# Notes'], 'notes.md', { type: 'text/markdown' });
    fireEvent.change(fileInput, { target: { files: [validFile] } });

    await waitFor(() => {
      expect(documentsApi.attachNewDocument).toHaveBeenCalledWith('rec-1', {
        file: validFile,
        ownership_token: undefined,
      });
      expect(screen.getByTestId('context-file-item-doc-2')).toBeInTheDocument();
    });
  });

  it('opens Link Existing Document modal, excludes already attached IDs, and links a document', async () => {
    vi.mocked(documentsApi.listRecordingAttachments).mockResolvedValue([completedAttachment]);
    vi.mocked(documentsApi.listRecordings).mockResolvedValue({
      items: [
        {
          id: 'doc-1',
          title: 'Q4 Product Brief',
          original_filename: 'q4_brief.pdf',
          file_size_bytes: 2048,
          duration_seconds: 0,
          source_type: 'UPLOAD',
          status: 'COMPLETED',
          selected_template: 'GENERAL',
          output_language: 'en',
          created_at: '2026-10-01T00:00:00Z',
          updated_at: '2026-10-01T00:00:00Z',
        },
        {
          id: 'doc-3',
          title: 'Architecture Spec',
          original_filename: 'arch_spec.docx',
          file_size_bytes: 4096,
          duration_seconds: 0,
          source_type: 'UPLOAD',
          status: 'COMPLETED',
          selected_template: 'GENERAL',
          output_language: 'en',
          created_at: '2026-10-02T00:00:00Z',
          updated_at: '2026-10-02T00:00:00Z',
        },
      ],
      pagination: {
        page: 1,
        limit: 50,
        totalItems: 2,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    });
    vi.mocked(documentsApi.linkExistingDocument).mockResolvedValue({
      id: 'att-3',
      document_id: 'doc-3',
      title: 'Architecture Spec',
      original_filename: 'arch_spec.docx',
      file_size_bytes: 4096,
      status: 'COMPLETED',
    });

    render(<ContextFilesPanel recordingId="rec-1" isGuest={false} />);

    await waitFor(() => {
      expect(screen.getByTestId('context-file-item-doc-1')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('link-existing-doc-btn'));

    await waitFor(() => {
      expect(documentsApi.listRecordings).toHaveBeenCalledWith({
        item_type: 'DOCUMENT',
        limit: 50,
      });
      expect(screen.getByTestId('linkable-document-doc-3')).toBeInTheDocument();
    });

    // doc-1 is already attached so it must be excluded
    expect(screen.queryByTestId('linkable-document-doc-1')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('link-document-btn-doc-3'));

    await waitFor(() => {
      expect(documentsApi.linkExistingDocument).toHaveBeenCalledWith('rec-1', 'doc-3');
      expect(screen.getByTestId('context-file-item-doc-3')).toBeInTheDocument();
    });
  });

  it('enforces guest 1-file and 5MB limit and passes ownershipToken', async () => {
    vi.mocked(documentsApi.listRecordingAttachments).mockResolvedValue([]);
    vi.mocked(documentsApi.attachNewDocument).mockResolvedValue({
      id: 'att-g1',
      document_id: 'doc-g1',
      title: 'guest_doc.txt',
      original_filename: 'guest_doc.txt',
      file_size_bytes: 1024,
      status: 'COMPLETED',
    });

    render(
      <ContextFilesPanel
        recordingId="rec-guest"
        isGuest={true}
        ownershipToken="tok-guest-123"
      />
    );

    await waitFor(() => {
      expect(documentsApi.listRecordingAttachments).toHaveBeenCalledWith(
        'rec-guest',
        'tok-guest-123'
      );
    });

    // Link existing button should not be visible for guests
    expect(screen.queryByTestId('link-existing-doc-btn')).not.toBeInTheDocument();
    expect(screen.getByTestId('guest-limit-hint')).toBeInTheDocument();

    const fileInput = screen.getByTestId('context-file-input') as HTMLInputElement;

    // Reject >5 MB for guest
    const bigGuestFile = new File(['x'], 'big.pdf', { type: 'application/pdf' });
    Object.defineProperty(bigGuestFile, 'size', { value: 6 * 1024 * 1024 });
    fireEvent.change(fileInput, { target: { files: [bigGuestFile] } });
    expect(toast.error).toHaveBeenCalled();
    expect(documentsApi.attachNewDocument).not.toHaveBeenCalled();

    // Valid <=5 MB upload for guest
    const validGuestFile = new File(['hello'], 'guest_doc.txt', { type: 'text/plain' });
    fireEvent.change(fileInput, { target: { files: [validGuestFile] } });

    await waitFor(() => {
      expect(documentsApi.attachNewDocument).toHaveBeenCalledWith('rec-guest', {
        file: validGuestFile,
        ownership_token: 'tok-guest-123',
      });
      expect(screen.getByTestId('context-file-item-doc-g1')).toBeInTheDocument();
    });

    // Upload button is now disabled after 1 attachment, and no /documents/[id] link is rendered
    expect(screen.getByTestId('upload-context-file-btn')).toBeDisabled();
    expect(screen.queryByTestId('context-file-link-doc-g1')).not.toBeInTheDocument();
    expect(screen.getByTestId('context-file-title-doc-g1')).toHaveTextContent('guest_doc.txt');
  });

  it('hides upload, link, and detach controls for VIEWER role in workspace', async () => {
    useWorkspaceStore.setState({
      activeWorkspace: {
        id: 'ws-1',
        name: 'Team WS',
        slug: 'team-ws',
        owner_id: 'owner-1',
        role: 'viewer',
        created_at: '2026-01-01T00:00:00Z',
      },
    });
    vi.mocked(documentsApi.listRecordingAttachments).mockResolvedValue([completedAttachment]);

    render(<ContextFilesPanel recordingId="rec-1" isGuest={false} />);

    await waitFor(() => {
      expect(screen.getByTestId('context-file-item-doc-1')).toBeInTheDocument();
    });

    expect(screen.queryByTestId('upload-context-file-btn')).not.toBeInTheDocument();
    expect(screen.queryByTestId('link-existing-doc-btn')).not.toBeInTheDocument();
    expect(screen.queryByTestId('detach-context-file-btn-doc-1')).not.toBeInTheDocument();
    expect(screen.getByTestId('download-context-file-btn-doc-1')).toBeInTheDocument();
  });

  it('polls briefly while an attachment is processing and stops once completed', async () => {
    vi.useFakeTimers();
    const extractingAtt: RecordingAttachmentItem = {
      ...completedAttachment,
      status: 'EXTRACTING',
    };
    vi.mocked(documentsApi.listRecordingAttachments)
      .mockResolvedValueOnce([extractingAtt])
      .mockResolvedValueOnce([completedAttachment]);

    render(<ContextFilesPanel recordingId="rec-1" isGuest={false} />);

    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.getByTestId('context-file-status-doc-1')).toHaveTextContent('EXTRACTING');
    expect(screen.getByTestId('context-file-link-doc-1')).toHaveAttribute(
      'href',
      '/documents/doc-1/processing'
    );

    await act(async () => {
      vi.advanceTimersByTime(3000);
      await Promise.resolve();
    });

    expect(documentsApi.listRecordingAttachments).toHaveBeenCalledTimes(2);
    expect(screen.getByTestId('context-file-status-doc-1')).toHaveTextContent('COMPLETED');
    expect(screen.getByTestId('context-file-link-doc-1')).toHaveAttribute(
      'href',
      '/documents/doc-1'
    );
  });
});
