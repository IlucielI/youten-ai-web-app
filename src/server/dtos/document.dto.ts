import type { ItemType } from '../constants/recording.constant';

export interface DocumentUploadResponse {
  id: string;
  workspace_id?: string | null;
  folder_id?: string | null;
  title: string;
  original_filename: string;
  item_type: typeof ItemType.DOCUMENT;
  mime_type?: string | null;
  file_size_bytes: number;
  status: string;
  selected_template: string;
  output_language: string;
  is_guest: boolean;
  created_at: string;
}

export interface DocumentDownloadResponse {
  download_url: string;
  filename: string;
  mime_type?: string | null;
}

export interface RecordingAttachmentItem {
  id: string;
  document_id?: string;
  title: string;
  original_filename: string;
  mime_type?: string | null;
  file_size_bytes?: number;
  status?: string;
  created_at?: string;
}

export interface RecordingAttachmentsResponse {
  attachments: RecordingAttachmentItem[];
}

export interface LinkExistingDocumentRequest {
  document_id: string;
}

export interface UploadDocumentParams {
  file: File;
  folder_id?: string;
  title?: string;
  selected_template?: string;
  output_language?: string;
}

export interface AttachNewDocumentParams {
  file: File;
  title?: string;
  output_language?: string;
  ownership_token?: string;
}
