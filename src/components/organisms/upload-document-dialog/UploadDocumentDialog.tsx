'use client';

import React, { useState, useRef, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/atoms/dialog';
import { Button } from '@/components/atoms/button';
import { Badge } from '@/components/atoms/badge';
import { Input } from '@/components/atoms/input';
import { Label } from '@/components/atoms/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/atoms/select';
import { SearchableSelect, SearchableSelectOption } from '@/components/molecules/searchable-select';
import {
  formatFileSize,
} from '@/components/organisms/upload-dropzone';
import { uploadDocument } from '@/lib/documents-api';
import {
  SupportedDocumentExtensions,
  SupportedDocumentMimeTypes,
  DocumentLimits,
  LanguageOption,
} from '@/server/constants/recording.constant';
import { TemplateKey, DefaultTemplateKey } from '@/server/constants/template.constant';
import { useTemplates } from '@/hooks';
import { useTranslation } from '@/locales';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import {
  UploadCloud,
  FileText,
  X,
  AlertTriangle,
  Loader2,
  FolderOpen,
  Sparkles,
} from 'lucide-react';
import type { DocumentUploadResponse } from '@/server/dtos/document.dto';

export interface UploadDocumentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activeFolder?: { id: string; name: string } | null;
  onUploadSuccess?: (doc: DocumentUploadResponse) => void;
}

function isSupportedDocumentExtension(fileName: string): boolean {
  const ext = `.${fileName.split('.').pop()?.toLowerCase()}`;
  return (SupportedDocumentExtensions as readonly string[]).includes(ext);
}

function validateDocumentFile(
  file: File,
  t: (key: string, params?: Record<string, string | number>) => string
): string | null {
  if (!isSupportedDocumentExtension(file.name)) {
    return t('documents.uploadDialog.unsupportedFormat');
  }

  const isValidMime =
    !file.type ||
    (SupportedDocumentMimeTypes as readonly string[]).includes(file.type) ||
    file.type === 'application/octet-stream';

  if (!isValidMime) {
    return t('documents.uploadDialog.unsupportedFormat');
  }

  const maxBytes = DocumentLimits.MAX_DOCUMENT_SIZE_MB * 1024 * 1024;
  if (file.size > maxBytes) {
    return t('documents.uploadDialog.fileTooLarge', {
      size: DocumentLimits.MAX_DOCUMENT_SIZE_MB,
    });
  }

  return null;
}

export const UploadDocumentDialog: React.FC<UploadDocumentDialogProps> = ({
  open,
  onOpenChange,
  activeFolder = null,
  onUploadSuccess,
}) => {
  const router = useRouter();
  const { t } = useTranslation();
  const { templates } = useTemplates();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isDragOver, setIsDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [templateCategory, setTemplateCategory] = useState<TemplateKey>(DefaultTemplateKey);
  const [outputLanguage, setOutputLanguage] = useState<string>(LanguageOption.AUTO);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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

  const resetForm = () => {
    setSelectedFile(null);
    setTitle('');
    setTemplateCategory(DefaultTemplateKey);
    setOutputLanguage(LanguageOption.AUTO);
    setErrorMessage(null);
    setIsDragOver(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (isUploading) return;
    if (!nextOpen) {
      resetForm();
    }
    onOpenChange(nextOpen);
  };

  const handleFile = (file: File) => {
    setErrorMessage(null);
    const validationError = validateDocumentFile(file, t);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setSelectedFile(file);
    const lastDot = file.name.lastIndexOf('.');
    const baseName = lastDot > 0 ? file.name.substring(0, lastDot) : file.name;
    setTitle(baseName);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFile(file);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFile(file);
      e.target.value = '';
    }
  };

  const handleSubmit = async () => {
    if (!selectedFile || isUploading) return;

    setIsUploading(true);
    setErrorMessage(null);

    try {
      const doc = await uploadDocument({
        file: selectedFile,
        folder_id: activeFolder?.id,
        title: title.trim() || selectedFile.name,
        selected_template: templateCategory,
        output_language: outputLanguage,
      });

      resetForm();
      onOpenChange(false);
      toast.success(t('documents.uploadDialog.uploadSuccess'));
      onUploadSuccess?.(doc);
      router.push(`/documents/${doc.id}/processing`);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : t('documents.uploadDialog.uploadError');
      setErrorMessage(msg);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-xl" data-testid="upload-document-dialog">
        <DialogHeader>
          <DialogTitle>{t('documents.uploadDialog.title')}</DialogTitle>
          <DialogDescription>{t('documents.uploadDialog.subtitle')}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Target Folder Info */}
          <div
            data-testid="upload-document-target-folder"
            className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/50 border border-border/70 rounded-xl px-3 py-2"
          >
            <FolderOpen className="w-4 h-4 text-primary shrink-0" />
            <span className="font-medium">{t('documents.uploadDialog.targetFolderLabel')}</span>
            <Badge variant="secondary" className="text-xs font-semibold">
              {activeFolder?.name || t('documents.uploadDialog.rootFolder')}
            </Badge>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept={SupportedDocumentExtensions.join(',')}
            onChange={handleInputChange}
            className="hidden"
            data-testid="document-file-input"
          />

          {!selectedFile ? (
            <div
              onDrop={handleDrop}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOver(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                if (e.relatedTarget && e.currentTarget.contains(e.relatedTarget as Node)) {
                  return;
                }
                setIsDragOver(false);
              }}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              role="button"
              tabIndex={0}
              data-testid="document-drop-target"
              className={cn(
                'group flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition-all cursor-pointer',
                isDragOver
                  ? 'border-primary bg-primary/10 scale-[1.01]'
                  : 'border-border/90 bg-card/60 hover:border-primary/50 hover:bg-card/90'
              )}
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 mb-3 group-hover:scale-110 transition-transform">
                <UploadCloud className="h-6 w-6" />
              </div>

              <h3 className="text-sm font-bold text-foreground">
                {t('documents.uploadDialog.dropTitle')}
              </h3>
              <p className="text-xs text-muted-foreground mt-1">
                {t('documents.uploadDialog.orChoosePrefix')}{' '}
                <span className="font-semibold text-primary underline">
                  {t('documents.uploadDialog.orChooseLink')}
                </span>
              </p>

              <div className="flex flex-wrap items-center justify-center gap-1.5 mt-4">
                {SupportedDocumentExtensions.map((ext) => (
                  <span
                    key={ext}
                    className="rounded-md bg-muted px-2 py-0.5 text-[10px] font-semibold text-foreground/80 border border-border/80"
                  >
                    {ext}
                  </span>
                ))}
              </div>

              <p className="text-xs text-muted-foreground mt-3 font-medium">
                {t('documents.uploadDialog.maxSize', {
                  size: DocumentLimits.MAX_DOCUMENT_SIZE_MB,
                })}
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-border/80 bg-card/60 p-4 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-border/40">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 shrink-0">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-semibold text-foreground truncate">
                      {selectedFile.name}
                    </h4>
                    <p className="text-xs text-muted-foreground">
                      {formatFileSize(selectedFile.size)}
                    </p>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => {
                    setSelectedFile(null);
                    setTitle('');
                    setErrorMessage(null);
                  }}
                  disabled={isUploading}
                  title={t('documents.uploadDialog.changeFile')}
                  data-testid="clear-document-file-btn"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="document-title" className="text-xs font-semibold text-foreground">
                  {t('documents.uploadDialog.titleLabel')}
                </Label>
                <Input
                  id="document-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  disabled={isUploading}
                  placeholder={t('documents.uploadDialog.titlePlaceholder')}
                  className="text-xs"
                  data-testid="document-title-input"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="document-template" className="text-xs font-semibold text-foreground">
                    {t('documents.uploadDialog.templateLabel')}
                  </Label>
                  <SearchableSelect
                    id="document-template"
                    data-testid="document-template-select"
                    value={templateCategory}
                    onValueChange={(val) => setTemplateCategory(val as TemplateKey)}
                    options={templateOptions}
                    disabled={isUploading}
                    placeholder={t('documents.uploadDialog.templateLabel')}
                    searchPlaceholder="Cari template..."
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="document-output-lang" className="text-xs font-semibold text-foreground">
                    {t('documents.uploadDialog.outputLanguageLabel')}
                  </Label>
                  <Select
                    value={outputLanguage}
                    onValueChange={setOutputLanguage}
                    disabled={isUploading}
                  >
                    <SelectTrigger
                      id="document-output-lang"
                      data-testid="document-output-lang-select"
                      className="text-xs"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={LanguageOption.AUTO}>
                        {t('ingestion.upload.languageAutoDetect')}
                      </SelectItem>
                      <SelectItem value={LanguageOption.ID}>
                        {t('ingestion.upload.languageId')}
                      </SelectItem>
                      <SelectItem value={LanguageOption.EN}>
                        {t('ingestion.upload.languageEn')}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Button
                type="button"
                className="w-full font-bold gap-2 cursor-pointer"
                disabled={isUploading}
                onClick={handleSubmit}
                data-testid="submit-document-upload-btn"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{t('documents.uploadDialog.uploading')}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>{t('documents.uploadDialog.submit')}</span>
                  </>
                )}
              </Button>
            </div>
          )}

          {errorMessage && (
            <div
              data-testid="document-upload-error"
              className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-xs text-destructive"
            >
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
