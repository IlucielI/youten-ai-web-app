import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { UploadDropzone, formatFileSize } from './UploadDropzone';
import { TemplateKey } from '@/server/constants/template.constant';

describe('UploadDropzone Organism', () => {
  it('formats file sizes safely for valid and edge cases', () => {
    expect(formatFileSize(0)).toBe('0 B');
    expect(formatFileSize(-100)).toBe('0 B');
    expect(formatFileSize(NaN)).toBe('0 B');
    expect(formatFileSize(Infinity)).toBe('0 B');
    expect(formatFileSize(1024)).toBe('1.0 KB');
    expect(formatFileSize(1024 * 1024 * 5)).toBe('5.0 MB');
    expect(formatFileSize(Number.MAX_VALUE)).toContain('GB');
  });
  it('renders dropzone target with supported extensions', () => {
    render(<UploadDropzone />);

    expect(screen.getByTestId('upload-dropzone')).toBeInTheDocument();
    expect(screen.getByText('Tarik & Lepas File Rekaman di Sini')).toBeInTheDocument();
    expect(screen.getByText('.mp3')).toBeInTheDocument();
    expect(screen.getByText('.mp4')).toBeInTheDocument();
  });

  it('manages dragOver and dragLeave states properly with child elements', () => {
    render(<UploadDropzone />);

    const dropArea = screen.getByTestId('drop-target-area');

    fireEvent.dragOver(dropArea);
    expect(dropArea.className).toContain('border-primary');

    // Drag leave to internal child element (should stay dragOver)
    const child = dropArea.querySelector('h3')!;
    fireEvent.dragLeave(dropArea, { relatedTarget: child });
    expect(dropArea.className).toContain('border-primary');

    // Drag leave completely out of drop area
    fireEvent.dragLeave(dropArea, { relatedTarget: document.body });
    expect(dropArea.className).not.toContain('border-primary bg-primary/10');
  });

  it('rejects unsupported file formats with error message', () => {
    render(<UploadDropzone />);

    const file = new File(['dummy'], 'document.pdf', { type: 'application/pdf' });
    const fileInput = screen.getByTestId('file-input');

    fireEvent.change(fileInput, { target: { files: [file] } });

    expect(screen.getByTestId('upload-error-alert')).toBeInTheDocument();
    expect(screen.getByText(/Format file tidak didukung/)).toBeInTheDocument();
  });

  it('rejects files with supported extension but unsupported MIME type', () => {
    render(<UploadDropzone />);

    const file = new File(['malicious payload'], 'malicious.mp3', { type: 'text/plain' });
    const fileInput = screen.getByTestId('file-input');

    fireEvent.change(fileInput, { target: { files: [file] } });

    expect(screen.getByTestId('upload-error-alert')).toBeInTheDocument();
    expect(screen.getByText(/Format file tidak didukung/)).toBeInTheDocument();
  });

  it('accepts valid media file, populates title, and allows changing template', () => {
    render(<UploadDropzone />);

    const file = new File(['fake audio'], 'meeting-audio.mp3', { type: 'audio/mp3' });
    const fileInput = screen.getByTestId('file-input');

    fireEvent.change(fileInput, { target: { files: [file] } });

    expect(screen.getByText('meeting-audio.mp3')).toBeInTheDocument();
    const titleInput = screen.getByTestId('recording-title-input') as HTMLInputElement;
    expect(titleInput.value).toBe('meeting-audio');

    // Change template to MOM
    const templateSelect = screen.getByTestId('template-select') as HTMLSelectElement;
    fireEvent.change(templateSelect, { target: { value: TemplateKey.MOM } });
    expect(templateSelect.value).toBe(TemplateKey.MOM);
  });

  it('clears selected file when clear button is clicked', () => {
    render(<UploadDropzone />);

    const file = new File(['audio'], 'team-sync.m4a', { type: 'audio/m4a' });
    const fileInput = screen.getByTestId('file-input');
    fireEvent.change(fileInput, { target: { files: [file] } });

    expect(screen.getByText('team-sync.m4a')).toBeInTheDocument();

    const clearBtn = screen.getByTestId('clear-file-btn');
    fireEvent.click(clearBtn);

    expect(screen.getByText('Tarik & Lepas File Rekaman di Sini')).toBeInTheDocument();
  });

  it('submits file calling onUploadFile and onUploadComplete', async () => {
    const handleUploadFile = vi.fn().mockResolvedValue({
      id: 'rec-123',
      ownershipToken: 'guest-tok-abc',
    });
    const handleComplete = vi.fn();

    render(
      <UploadDropzone
        onUploadFile={handleUploadFile}
        onUploadComplete={handleComplete}
      />
    );

    const file = new File(['content'], 'interview.wav', { type: 'audio/wav' });
    const fileInput = screen.getByTestId('file-input');
    fireEvent.change(fileInput, { target: { files: [file] } });

    const startBtn = screen.getByTestId('start-upload-btn');
    fireEvent.click(startBtn);

    await waitFor(() => {
      expect(handleUploadFile).toHaveBeenCalledWith(
        file,
        expect.objectContaining({
          title: 'interview',
          templateCategory: TemplateKey.GENERAL,
          sourceLanguage: 'auto',
          outputLanguage: 'auto',
          targetAudience: undefined,
          onProgress: expect.any(Function),
        })
      );
      expect(handleComplete).toHaveBeenCalledWith('rec-123', 'guest-tok-abc');
    });
  });

  it('allows configuring source language, output language, and target audience on upload', async () => {
    const handleUploadFile = vi.fn().mockResolvedValue({ id: 'rec-456' });
    render(<UploadDropzone onUploadFile={handleUploadFile} />);

    const file = new File(['content'], 'sync.mp3', { type: 'audio/mp3' });
    fireEvent.change(screen.getByTestId('file-input'), { target: { files: [file] } });

    fireEvent.change(screen.getByTestId('upload-source-language-select'), { target: { value: 'id' } });
    fireEvent.change(screen.getByTestId('upload-output-language-select'), { target: { value: 'en' } });
    fireEvent.change(screen.getByTestId('upload-target-audience-select'), { target: { value: 'Dev → PM' } });

    fireEvent.click(screen.getByTestId('start-upload-btn'));

    await waitFor(() => {
      expect(handleUploadFile).toHaveBeenCalledWith(
        file,
        expect.objectContaining({
          sourceLanguage: 'id',
          outputLanguage: 'en',
          targetAudience: 'Dev → PM',
        })
      );
    });
  });

  it('updates progress indicator dynamically when onProgress callback is invoked', async () => {
    let capturedProgressCb: ((pct: number) => void) | null = null;
    let resolveUpload: ((val: { id: string }) => void) | null = null;
    const uploadPromise = new Promise<{ id: string }>((resolve) => {
      resolveUpload = resolve;
    });

    const handleUploadFile = vi.fn().mockImplementation((_file, options) => {
      capturedProgressCb = options.onProgress;
      return uploadPromise;
    });

    render(<UploadDropzone onUploadFile={handleUploadFile} />);

    const file = new File(['content'], 'speech.mp3', { type: 'audio/mpeg' });
    fireEvent.change(screen.getByTestId('file-input'), { target: { files: [file] } });
    fireEvent.click(screen.getByTestId('start-upload-btn'));

    await waitFor(() => {
      expect(capturedProgressCb).not.toBeNull();
    });

    // Simulate progress event at 65%
    capturedProgressCb!(65);

    expect(await screen.findByText('65%')).toBeInTheDocument();

    // Clean up pending upload promise
    resolveUpload!({ id: 'rec-progress' });
  });

  it('does not show upload failure when onUploadComplete throws an error', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const handleUploadFile = vi.fn().mockResolvedValue({
      id: 'rec-456',
      ownershipToken: 'tok-xyz',
    });
    const handleComplete = vi.fn().mockImplementation(() => {
      throw new Error('Callback routing failure');
    });

    render(
      <UploadDropzone
        onUploadFile={handleUploadFile}
        onUploadComplete={handleComplete}
      />
    );

    const file = new File(['data'], 'presentation.mp3', { type: 'audio/mp3' });
    fireEvent.change(screen.getByTestId('file-input'), { target: { files: [file] } });
    fireEvent.click(screen.getByTestId('start-upload-btn'));

    await waitFor(() => {
      expect(handleUploadFile).toHaveBeenCalled();
      expect(handleComplete).toHaveBeenCalled();
    });

    expect(screen.queryByText('Callback routing failure')).not.toBeInTheDocument();
    consoleSpy.mockRestore();
  });

  it('triggers file picker on Enter or Space key press', () => {
    render(<UploadDropzone />);

    const dropArea = screen.getByTestId('drop-target-area');
    const fileInput = screen.getByTestId('file-input');
    const clickSpy = vi.spyOn(fileInput, 'click');

    // Press Enter
    fireEvent.keyDown(dropArea, { key: 'Enter', code: 'Enter' });
    expect(clickSpy).toHaveBeenCalledTimes(1);

    // Press Space
    fireEvent.keyDown(dropArea, { key: ' ', code: 'Space' });
    expect(clickSpy).toHaveBeenCalledTimes(2);

    clickSpy.mockRestore();
  });

  it('resets input value after file selection to allow selecting the same file again', () => {
    render(<UploadDropzone />);

    const fileInput = screen.getByTestId('file-input') as HTMLInputElement;
    const file = new File(['content'], 'sample.mp3', { type: 'audio/mp3' });

    fireEvent.change(fileInput, { target: { files: [file] } });

    expect(screen.getByText('sample.mp3')).toBeInTheDocument();
    expect(fileInput.value).toBe('');
  });

  it('renders custom max file size label when maxSizeMB is provided', () => {
    render(<UploadDropzone maxSizeMB={1000} />);
    expect(screen.getByText('Maksimal ukuran file: 1000 MB')).toBeInTheDocument();
  });

  it('rejects file exceeding custom maxSizeMB', () => {
    render(<UploadDropzone maxSizeMB={10} />);
    const largeFile = new File(['x'], 'large.mp3', { type: 'audio/mp3' });
    Object.defineProperty(largeFile, 'size', { value: 15 * 1024 * 1024 });

    const fileInput = screen.getByTestId('file-input');
    fireEvent.change(fileInput, { target: { files: [largeFile] } });

    expect(screen.getByTestId('upload-error-alert')).toBeInTheDocument();
    expect(screen.getByText(/Ukuran file melebihi batas maksimal 10 MB/)).toBeInTheDocument();
  });

  it('accepts document files when acceptDocuments is true and routes to onUploadDocument', async () => {
    const handleUploadFile = vi.fn();
    const handleUploadDocument = vi.fn().mockResolvedValue({ id: 'doc-999' });
    const handleComplete = vi.fn();

    render(
      <UploadDropzone
        acceptDocuments={true}
        onUploadFile={handleUploadFile}
        onUploadDocument={handleUploadDocument}
        onUploadComplete={handleComplete}
      />
    );

    expect(screen.getByText('.pdf')).toBeInTheDocument();
    expect(screen.getByText('.docx')).toBeInTheDocument();

    const pdfFile = new File(['%PDF-1.4'], 'architecture.pdf', { type: 'application/pdf' });
    fireEvent.change(screen.getByTestId('file-input'), { target: { files: [pdfFile] } });

    expect(screen.getByTestId('detected-document-badge')).toBeInTheDocument();
    expect(screen.getByText('architecture.pdf')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('start-upload-btn'));

    await waitFor(() => {
      expect(handleUploadDocument).toHaveBeenCalledWith(
        pdfFile,
        expect.objectContaining({
          title: 'architecture',
          templateCategory: TemplateKey.GENERAL,
          outputLanguage: 'auto',
          onProgress: expect.any(Function),
        })
      );
      expect(handleUploadFile).not.toHaveBeenCalled();
      expect(handleComplete).toHaveBeenCalledWith('doc-999', undefined, true);
    });
  });

  it('rejects document files larger than 20 MB even when audio maxSizeMB is larger', () => {
    render(<UploadDropzone acceptDocuments={true} maxSizeMB={100} />);
    const bigPdf = new File(['x'], 'huge.pdf', { type: 'application/pdf' });
    Object.defineProperty(bigPdf, 'size', { value: 25 * 1024 * 1024 });

    fireEvent.change(screen.getByTestId('file-input'), { target: { files: [bigPdf] } });

    expect(screen.getByTestId('upload-error-alert')).toBeInTheDocument();
    expect(screen.getByText(/Ukuran dokumen melebihi batas maksimal 20 MB/)).toBeInTheDocument();
  });
});
