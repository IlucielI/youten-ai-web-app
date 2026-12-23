import { z } from 'zod';
import { ItemType } from '../constants/recording.constant';

export const DocumentUploadResponseSchema = z.object({
  id: z.string().uuid(),
  workspace_id: z.string().uuid().nullable().optional(),
  folder_id: z.string().uuid().nullable().optional(),
  title: z.string(),
  original_filename: z.string(),
  item_type: z.literal(ItemType.DOCUMENT),
  mime_type: z.string().nullable().optional(),
  file_size_bytes: z.number().int().nonnegative(),
  status: z.string(),
  selected_template: z.string(),
  output_language: z.string(),
  is_guest: z.boolean(),
  created_at: z.string(),
});
export type DocumentUploadResponseDto = z.infer<typeof DocumentUploadResponseSchema>;

export const DocumentDownloadResponseSchema = z.object({
  download_url: z.string().url(),
  filename: z.string(),
  mime_type: z.string().nullable().optional(),
});
export type DocumentDownloadResponseDto = z.infer<typeof DocumentDownloadResponseSchema>;

export const RecordingAttachmentItemSchema = z.object({
  id: z.string().uuid(),
  document_id: z.string().uuid().optional(),
  title: z.string(),
  original_filename: z.string(),
  mime_type: z.string().nullable().optional(),
  file_size_bytes: z.number().int().nonnegative().optional(),
  status: z.string().optional(),
  created_at: z.string().optional(),
});
export type RecordingAttachmentItemDto = z.infer<typeof RecordingAttachmentItemSchema>;

export const RecordingAttachmentsResponseSchema = z.object({
  attachments: z.array(RecordingAttachmentItemSchema),
});
export type RecordingAttachmentsResponseDto = z.infer<typeof RecordingAttachmentsResponseSchema>;

export const LinkExistingDocumentRequestSchema = z.object({
  document_id: z.string().uuid('Invalid document ID'),
});
export type LinkExistingDocumentRequestInput = z.infer<typeof LinkExistingDocumentRequestSchema>;
