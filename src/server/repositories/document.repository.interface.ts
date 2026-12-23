import {
  DocumentUploadResponse,
  DocumentDownloadResponse,
  RecordingAttachmentsResponse,
  RecordingAttachmentItem,
} from '../dtos/document.dto';
import { ApiResponse, BaseResponse } from '../dtos/response.dto';

export interface IDocumentRepository {
  uploadDocument(formData: FormData): Promise<ApiResponse<DocumentUploadResponse>>;
  getDownloadUrl(id: string, ownershipToken?: string): Promise<ApiResponse<DocumentDownloadResponse>>;
  listRecordingAttachments(
    recordingId: string,
    ownershipToken?: string
  ): Promise<ApiResponse<RecordingAttachmentsResponse>>;
  attachNewDocument(
    recordingId: string,
    formData: FormData,
    ownershipToken?: string
  ): Promise<ApiResponse<RecordingAttachmentItem>>;
  linkExistingDocument(
    recordingId: string,
    documentId: string
  ): Promise<ApiResponse<RecordingAttachmentItem>>;
  detachDocument(
    recordingId: string,
    docId: string,
    ownershipToken?: string
  ): Promise<BaseResponse>;
}
