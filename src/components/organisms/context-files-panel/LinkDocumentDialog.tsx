'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { FileText, Loader2, Search, Link2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/atoms/dialog';
import { Button } from '@/components/atoms/button';
import { Input } from '@/components/atoms/input';
import { formatFileSize } from '@/components/organisms/upload-dropzone';
import { listRecordings, linkExistingDocument } from '@/lib/documents-api';
import { ItemType } from '@/server/constants/recording.constant';
import { useTranslation } from '@/locales';
import type { RecordingAttachmentItem } from '@/server/dtos/document.dto';
import type { RecordingListItem } from '@/server/dtos/recording.dto';

export interface LinkDocumentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  recordingId: string;
  attachedDocumentIds: Set<string>;
  onLinked: (attachment: RecordingAttachmentItem) => void;
}

export const LinkDocumentDialog: React.FC<LinkDocumentDialogProps> = ({
  open,
  onOpenChange,
  recordingId,
  attachedDocumentIds,
  onLinked,
}) => {
  const { t } = useTranslation();
  const [documents, setDocuments] = useState<RecordingListItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [linkingId, setLinkingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!open) {
      setSearchQuery('');
      return;
    }

    let isMounted = true;
    setIsLoading(true);
    listRecordings({ item_type: ItemType.DOCUMENT, limit: 50 })
      .then((res) => {
        if (!isMounted) return;
        setDocuments(Array.isArray(res?.items) ? res.items : []);
      })
      .catch(() => {
        if (!isMounted) return;
        setDocuments([]);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [open]);

  const availableDocuments = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return documents.filter((doc) => {
      if (attachedDocumentIds.has(doc.id)) return false;
      if (!query) return true;
      return (
        doc.title.toLowerCase().includes(query) ||
        doc.original_filename.toLowerCase().includes(query)
      );
    });
  }, [documents, attachedDocumentIds, searchQuery]);

  const handleLink = async (docId: string) => {
    setLinkingId(docId);
    try {
      const attachment = await linkExistingDocument(recordingId, docId);
      toast.success(t('documents.contextFiles.linkedSuccess'));
      onLinked(attachment);
      onOpenChange(false);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : t('documents.contextFiles.attachError');
      toast.error(message);
    } finally {
      setLinkingId(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-testid="link-document-dialog" className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t('documents.contextFiles.linkModalTitle')}</DialogTitle>
          <DialogDescription>
            {t('documents.contextFiles.linkModalDescription')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              data-testid="link-document-search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('documents.contextFiles.searchDocuments')}
              className="pl-9"
            />
          </div>

          <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
            {isLoading && (
              <div
                data-testid="link-document-loading"
                className="flex items-center justify-center py-8 gap-2 text-sm text-muted-foreground"
              >
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t('documents.contextFiles.loadingDocuments')}</span>
              </div>
            )}

            {!isLoading && availableDocuments.length === 0 && (
              <p
                data-testid="link-document-empty"
                className="text-sm text-muted-foreground text-center py-8"
              >
                {t('documents.contextFiles.noDocumentsToLink')}
              </p>
            )}

            {!isLoading &&
              availableDocuments.map((doc) => {
                const isLinking = linkingId === doc.id;
                return (
                  <div
                    key={doc.id}
                    data-testid={`linkable-document-${doc.id}`}
                    className="flex items-center justify-between gap-3 p-3 rounded-lg border border-border/70 bg-card hover:bg-muted/40 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">
                          {doc.title || doc.original_filename}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {doc.original_filename}
                          {doc.file_size_bytes > 0
                            ? ` · ${formatFileSize(doc.file_size_bytes)}`
                            : ''}
                        </p>
                      </div>
                    </div>

                    <Button
                      size="sm"
                      variant="outline"
                      data-testid={`link-document-btn-${doc.id}`}
                      disabled={linkingId !== null}
                      onClick={() => void handleLink(doc.id)}
                      className="shrink-0"
                    >
                      {isLinking ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                          {t('documents.contextFiles.linking')}
                        </>
                      ) : (
                        <>
                          <Link2 className="w-3.5 h-3.5 mr-1.5" />
                          {t('documents.contextFiles.linkButton')}
                        </>
                      )}
                    </Button>
                  </div>
                );
              })}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
