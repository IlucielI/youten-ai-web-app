'use client';

import React, { useState, useRef, useMemo } from 'react';
import {
  SupportedMediaExtensions,
  SupportedDocumentExtensions,
  SupportedDocumentMimeTypes,
  DocumentLimits,
  LanguageOption,
} from '@/server/constants/recording.constant';
import { TemplateKey, DefaultTemplateKey } from '@/server/constants/template.constant';
import { Button } from '@/components/atoms/button';
import { Badge } from '@/components/atoms/badge';
import { Input } from '@/components/atoms/input';
import { Label } from '@/components/atoms/label';
import { Progress } from '@/components/atoms/progress';
import { SearchableSelect, SearchableSelectOption } from '@/components/molecules/searchable-select';
import { LanguageAudienceControls } from '@/components/molecules/language-audience-controls';
import {
  UploadCloud,
  FileAudio,
  FileVideo,
  FileText,
  X,
  AlertTriangle,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTemplates } from '@/hooks';
import { useTranslation } from '@/locales';

export interface UploadDropzoneProps {
  onUploadFile?: (
    file: File,
    options: {
      title: string;
      templateCategory: TemplateKey;
      sourceLanguage?: string;
      outputLanguage?: string;
      targetAudience?: string;
      onProgress?: (percent: number) => void;
    }
  ) => Promise<{ id: string; ownershipToken?: string }>;
  onUploadDocument?: (
    file: File,
    options: {
      title: string;
      templateCategory: TemplateKey;
      outputLanguage?: string;
      onProgress?: (percent: number) => void;
    }
  ) => Promise<{ id: string; ownershipToken?: string }>;
  onUploadComplete?: (recordingId: string, ownershipToken?: string, isDocument?: boolean) => void;
  acceptDocuments?: boolean;
  maxSizeMB?: number;
  maxDocumentSizeMB?: number;
  className?: string;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const unitIndex = Math.min(Math.max(0, i), sizes.length - 1);
  return `${(bytes / Math.pow(k, unitIndex)).toFixed(1)} ${sizes[unitIndex]}`;
}

export function isSupportedExtension(fileName: string): boolean {
  const ext = `.${fileName.split('.').pop()?.toLowerCase()}`;
  return (SupportedMediaExtensions as readonly string[]).includes(ext);
}

export function isSupportedDocumentExtension(fileName: string): boolean {
  const ext = `.${fileName.split('.').pop()?.toLowerCase()}`;
  return (SupportedDocumentExtensions as readonly string[]).includes(ext);
}

export function isDocumentFile(file: File): boolean {
  if (isSupportedDocumentExtension(file.name)) {
    return true;
  }
  return Boolean(file.type && (SupportedDocumentMimeTypes as readonly string[]).includes(file.type));
}

export function UploadDropzone({
  onUploadFile,
  onUploadDocument,
  onUploadComplete,
  acceptDocuments = false,
  maxSizeMB = 500,
  maxDocumentSizeMB = DocumentLimits.MAX_DOCUMENT_SIZE_MB,
  className,
}: UploadDropzoneProps) {
  const { t } = useTranslation();
  const [isDragOver, setIsDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [templateCategory, setTemplateCategory] = useState<TemplateKey>(DefaultTemplateKey);
  const [sourceLanguage, setSourceLanguage] = useState<string>(LanguageOption.AUTO);
  const [outputLanguage, setOutputLanguage] = useState<string>(LanguageOption.AUTO);
  const [targetAudience, setTargetAudience] = useState<string>('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { templates } = useTemplates();

  const templateOptions: SearchableSelectOption[] = useMemo(
    () =>
      templates.map((tmpl) => ({
        value: tmpl.key,
        label: tmpl.label,
        description: tmpl.description,
        icon: tmpl.icon,
      })),
    [templates]
  );

  const fileInputRef = useRef<HTMLInputElement>(null);

  const acceptedExtensions = useMemo(
    () =>
      acceptDocuments
        ? [...SupportedMediaExtensions, ...SupportedDocumentExtensions]
        : [...SupportedMediaExtensions],
    [acceptDocuments]
  );

  const validateSelectedFile = (file: File): string | null => {
    const docCandidate = acceptDocuments && isSupportedDocumentExtension(file.name);
    if (docCandidate) {
      const isValidDocMime =
        !file.type ||
        (SupportedDocumentMimeTypes as readonly string[]).includes(file.type) ||
        file.type === 'application/octet-stream';
      if (!isValidDocMime) {
        return t('ingestion.upload.unsupportedFormat', {
          formats: acceptedExtensions.join(', '),
        });
      }
      if (file.size > maxDocumentSizeMB * 1024 * 1024) {
        return t('ingestion.upload.documentTooLarge', { size: maxDocumentSizeMB });
      }
      return null;
    }

    const isSupportedMediaMime =
      !file.type ||
      file.type.startsWith('audio/') ||
      file.type.startsWith('video/') ||
      file.type.startsWith('application/ogg');

    if (!isSupportedExtension(file.name) || !isSupportedMediaMime) {
      return t('ingestion.upload.unsupportedFormat', {
        formats: acceptedExtensions.join(', '),
      });
    }

    if (file.size > maxSizeMB * 1024 * 1024) {
      return t('ingestion.upload.fileTooLarge', { size: maxSizeMB });
    }

    return null;
  };

  const handleFile = (file: File) => {
    setErrorMessage(null);
    const validationError = validateSelectedFile(file);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setSelectedFile(file);
    // Auto-populate title with filename minus extension
    const baseName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
    setTitle(baseName);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.relatedTarget && e.currentTarget.contains(e.relatedTarget as Node)) {
      return;
    }
    setIsDragOver(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fileInputRef.current?.click();
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      if (file) {
        handleFile(file);
        e.target.value = '';
      }
    }
  };

  const handleClear = () => {
    setSelectedFile(null);
    setTitle('');
    setErrorMessage(null);
    setUploadProgress(0);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const isDocumentSelected = Boolean(selectedFile && acceptDocuments && isDocumentFile(selectedFile));

  const handleSubmit = async () => {
    if (!selectedFile || isUploading) return;

    let uploadResult: { id: string; ownershipToken?: string } | null = null;
    try {
      setIsUploading(true);
      setUploadProgress(15);
      setErrorMessage(null);

      if (isDocumentSelected && onUploadDocument) {
        setUploadProgress(20);
        const res = await onUploadDocument(selectedFile, {
          title: title.trim() || selectedFile.name,
          templateCategory,
          outputLanguage,
          onProgress: (percent: number) => {
            setUploadProgress(Math.min(100, Math.max(0, Math.round(percent))));
          },
        });
        setUploadProgress(100);
        uploadResult = res;
      } else if (onUploadFile) {
        setUploadProgress(10);
        const res = await onUploadFile(selectedFile, {
          title: title.trim() || selectedFile.name,
          templateCategory,
          sourceLanguage,
          outputLanguage,
          targetAudience: targetAudience.trim() || undefined,
          onProgress: (percent: number) => {
            setUploadProgress(Math.min(100, Math.max(0, Math.round(percent))));
          },
        });
        setUploadProgress(100);
        uploadResult = res;
      } else {
        // Fallback simulation
        setUploadProgress(100);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t('notifications.error.uploadFailed');
      setErrorMessage(msg);
      return;
    } finally {
      setIsUploading(false);
    }

    if (uploadResult && onUploadComplete) {
      try {
        if (isDocumentSelected) {
          onUploadComplete(uploadResult.id, uploadResult.ownershipToken, true);
        } else {
          onUploadComplete(uploadResult.id, uploadResult.ownershipToken);
        }
      } catch (err: unknown) {
        console.error('Error in onUploadComplete callback:', err);
      }
    }
  };

  const isVideo = selectedFile?.type.startsWith('video') || selectedFile?.name.endsWith('.mp4');

  return (
    <div
      data-testid="upload-dropzone"
      className={cn('w-full max-w-xl mx-auto space-y-4', className)}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept={acceptedExtensions.join(',')}
        onChange={handleInputChange}
        className="hidden"
        data-testid="file-input"
      />

      {/* Drop Zone Area */}
      {!selectedFile ? (
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => fileInputRef.current?.click()}
          className={cn(
            'group relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-10 text-center transition-all cursor-pointer',
            isDragOver
              ? 'border-primary bg-primary/10 scale-[1.01]'
              : 'border-border/90 bg-card/60 hover:border-primary/50 hover:bg-card/90 shadow-xs'
          )}
          data-testid="drop-target-area"
          role="button"
          tabIndex={0}
          onKeyDown={handleKeyDown}
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/15 text-primary border border-primary/30 mb-4 group-hover:scale-110 transition-transform">
            <UploadCloud className="h-7 w-7" />
          </div>

          <h3 className="text-base font-bold text-foreground">
            {acceptDocuments
              ? t('ingestion.upload.dragDropUnifiedTitle')
              : t('ingestion.upload.dragDropTitle')}
          </h3>
          <p className="text-xs text-muted-foreground mt-1.5 max-w-sm">
            {t('ingestion.upload.orChoosePrefix')}{' '}
            <span className="font-semibold text-primary underline">
              {t('ingestion.upload.orChooseLink')}
            </span>
          </p>

          <div className="flex flex-wrap items-center justify-center gap-1.5 mt-5">
            {acceptedExtensions.map((ext) => (
              <span
                key={ext}
                className="rounded-md bg-muted px-2 py-0.5 text-[10px] font-semibold text-foreground/80 border border-border/80 shadow-2xs"
              >
                {ext}
              </span>
            ))}
          </div>

          <p className="text-xs text-muted-foreground mt-3 font-medium">
            {t('ingestion.upload.maxSize', { size: maxSizeMB })}
            {acceptDocuments && ` • ${t('ingestion.upload.maxDocumentSize', { size: maxDocumentSizeMB })}`}
          </p>
        </div>
      ) : (
        /* Selected File Card & Configuration */
        <div className="rounded-2xl border border-border/80 bg-card/60 p-5 backdrop-blur-md shadow-md space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-border/40">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary border border-primary/30 shrink-0">
                {isDocumentSelected ? (
                  <FileText className="h-5 w-5" />
                ) : isVideo ? (
                  <FileVideo className="h-5 w-5" />
                ) : (
                  <FileAudio className="h-5 w-5" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-semibold text-foreground truncate max-w-xs sm:max-w-sm">
                    {selectedFile.name}
                  </h4>
                  {isDocumentSelected && (
                    <Badge
                      variant="secondary"
                      data-testid="detected-document-badge"
                      className="text-[10px] font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 shrink-0"
                    >
                      {t('ingestion.upload.detectedDocument')}
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  {formatFileSize(selectedFile.size)}
                </p>
              </div>
            </div>

            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={handleClear}
              disabled={isUploading}
              title={t('ingestion.upload.changeFile')}
              className="text-muted-foreground hover:text-rose-400"
              data-testid="clear-file-btn"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Title Configuration */}
          <div className="space-y-1.5">
            <Label htmlFor="recording-title" className="text-xs font-semibold text-foreground">
              {isDocumentSelected
                ? t('ingestion.upload.documentTitleLabel')
                : t('ingestion.upload.titleLabel')}
            </Label>
            <Input
              id="recording-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={isUploading}
              placeholder={
                isDocumentSelected
                  ? t('ingestion.upload.documentTitlePlaceholder')
                  : t('ingestion.upload.titlePlaceholder')
              }
              className="text-xs"
              data-testid="recording-title-input"
            />
          </div>

          {/* Template Category Picker */}
          <div className="space-y-1.5">
            <Label htmlFor="template-select" className="text-xs font-semibold text-foreground">
              {t('ingestion.upload.templateLabel')}
            </Label>
            <SearchableSelect
              id="template-select"
              data-testid="template-select"
              value={templateCategory}
              onValueChange={(val) => setTemplateCategory(val as TemplateKey)}
              options={templateOptions}
              disabled={isUploading}
              placeholder={t('ingestion.upload.templateLabel')}
              searchPlaceholder="Cari template..."
            />
          </div>

          {/* Language & Target Audience Controls */}
          <LanguageAudienceControls
            sourceLanguage={sourceLanguage}
            onSourceLanguageChange={setSourceLanguage}
            outputLanguage={outputLanguage}
            onOutputLanguageChange={setOutputLanguage}
            targetAudience={targetAudience}
            onTargetAudienceChange={setTargetAudience}
            disabled={isUploading}
            idPrefix="upload"
          />

          {/* Upload Progress Bar if uploading */}
          {isUploading && (
            <div className="space-y-1.5 pt-2" data-testid="upload-progress-container">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5 font-medium text-foreground">
                  <Loader2 className="h-3 w-3 animate-spin text-primary" />
                  {t('ingestion.upload.uploadingToStorage')}
                </span>
                <span className="font-semibold text-primary">{uploadProgress}%</span>
              </div>
              <Progress value={uploadProgress} className="h-2" />
            </div>
          )}

          {/* Action Button */}
          <div className="pt-2">
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={isUploading || !title.trim()}
              className="w-full text-xs gap-2"
              data-testid="start-upload-btn"
            >
              {isUploading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>
                    {isDocumentSelected
                      ? t('ingestion.upload.uploadingDocument')
                      : t('ingestion.upload.processingUpload')}
                  </span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>
                    {isDocumentSelected
                      ? t('ingestion.upload.startDocumentSynthesis')
                      : t('ingestion.upload.startSynthesis')}
                  </span>
                </>
              )}
            </Button>
          </div>
        </div>
      )}

      {/* Error Message Alert */}
      {errorMessage && (
        <div
          data-testid="upload-error-alert"
          className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 flex items-start gap-2.5 text-xs text-rose-300"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
          <span className="leading-relaxed">{errorMessage}</span>
        </div>
      )}
    </div>
  );
}
