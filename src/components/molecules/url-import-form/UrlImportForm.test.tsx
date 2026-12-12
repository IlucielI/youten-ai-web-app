import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { UrlImportForm } from './UrlImportForm';
import { TemplateKey } from '@/server/constants/template.constant';

describe('UrlImportForm Molecule', () => {
  it('renders form inputs with default state', () => {
    render(<UrlImportForm onSubmit={vi.fn()} />);

    expect(screen.getByTestId('url-import-form')).toBeInTheDocument();
    expect(screen.getByTestId('media-url-input')).toBeInTheDocument();
    expect(screen.getByTestId('url-template-select')).toBeInTheDocument();
    expect(screen.getByTestId('url-language-select')).toBeInTheDocument();
  });

  it('validates URL protocol and prevents submission of invalid URLs', async () => {
    const handleSubmit = vi.fn();
    render(<UrlImportForm onSubmit={handleSubmit} />);

    const urlInput = screen.getByTestId('media-url-input');
    fireEvent.change(urlInput, { target: { value: 'ftp://files.example.com/audio.mp3' } });

    const submitBtn = screen.getByTestId('submit-url-btn');
    fireEvent.click(submitBtn);

    expect(screen.getByTestId('url-error-alert')).toBeInTheDocument();
    expect(screen.getByText(/Tautan harus berupa URL web yang valid/)).toBeInTheDocument();
    expect(handleSubmit).not.toHaveBeenCalled();
  });

  it('rejects localhost and private IP addresses to prevent SSRF', async () => {
    const handleSubmit = vi.fn();
    render(<UrlImportForm onSubmit={handleSubmit} />);

    const urlInput = screen.getByTestId('media-url-input');
    const submitBtn = screen.getByTestId('submit-url-btn');

    // Test localhost
    fireEvent.change(urlInput, { target: { value: 'http://localhost:3000/test.mp3' } });
    fireEvent.click(submitBtn);
    expect(screen.getByTestId('url-error-alert')).toBeInTheDocument();
    expect(handleSubmit).not.toHaveBeenCalled();

    // Test private IP
    fireEvent.change(urlInput, { target: { value: 'http://192.168.1.100/secret.mp3' } });
    fireEvent.click(submitBtn);
    expect(screen.getByTestId('url-error-alert')).toBeInTheDocument();
    expect(handleSubmit).not.toHaveBeenCalled();

    // Test private IPv6
    fireEvent.change(urlInput, { target: { value: 'http://[fc00::1]/audio.mp3' } });
    fireEvent.click(submitBtn);
    expect(screen.getByTestId('url-error-alert')).toBeInTheDocument();
    expect(handleSubmit).not.toHaveBeenCalled();
  });

  it('submits valid media URL with selected template and language', async () => {
    const handleSubmit = vi.fn();
    render(<UrlImportForm onSubmit={handleSubmit} />);

    const urlInput = screen.getByTestId('media-url-input');
    fireEvent.change(urlInput, { target: { value: 'https://cdn.example.com/recordings/demo.mp4' } });

    const titleInput = screen.getByTestId('import-title-input');
    fireEvent.change(titleInput, { target: { value: 'Rapat Demo Produk' } });

    const templateSelect = screen.getByTestId('url-template-select');
    fireEvent.change(templateSelect, { target: { value: TemplateKey.TECH_REVIEW } });

    const langSelect = screen.getByTestId('url-language-select');
    fireEvent.change(langSelect, { target: { value: 'en' } });

    const outputLangSelect = screen.getByTestId('url-output-language-select');
    fireEvent.change(outputLangSelect, { target: { value: 'id' } });

    const audienceSelect = screen.getByTestId('url-target-audience-select');
    fireEvent.change(audienceSelect, { target: { value: 'Technical → Business' } });

    const submitBtn = screen.getByTestId('submit-url-btn');
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(handleSubmit).toHaveBeenCalledWith({
        url: 'https://cdn.example.com/recordings/demo.mp4',
        title: 'Rapat Demo Produk',
        templateCategory: TemplateKey.TECH_REVIEW,
        language: 'en',
        sourceLanguage: 'en',
        outputLanguage: 'id',
        targetAudience: 'Technical → Business',
      });
    });
  });

  it('displays error message when onSubmit throws an error', async () => {
    const handleSubmit = vi.fn().mockRejectedValue(new Error('Koneksi timeout'));
    render(<UrlImportForm onSubmit={handleSubmit} />);

    const urlInput = screen.getByTestId('media-url-input');
    fireEvent.change(urlInput, { target: { value: 'https://cdn.example.com/audio.mp3' } });
    fireEvent.click(screen.getByTestId('submit-url-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('url-error-alert')).toBeInTheDocument();
      expect(screen.getByText('Koneksi timeout')).toBeInTheDocument();
    });
  });

  it('renders default 2048 MB max size hint when maxSizeMB is not provided', () => {
    render(<UrlImportForm onSubmit={vi.fn()} />);
    expect(screen.getByText(/2048 MB/)).toBeInTheDocument();
  });

  it('renders custom max size hint when maxSizeMB is provided', () => {
    render(<UrlImportForm onSubmit={vi.fn()} maxSizeMB={1000} />);
    expect(screen.getByText(/1000 MB/)).toBeInTheDocument();
  });
});
