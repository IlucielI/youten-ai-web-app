import { IDocumentRepository } from './document.repository.interface';
import { IHttpClient, httpClient as defaultHttpClient } from '../datasources/http';
import {
  DocumentUploadResponse,
  DocumentDownloadResponse,
  RecordingAttachmentsResponse,
  RecordingAttachmentItem,
} from '../dtos/document.dto';
import { ApiResponse, BaseResponse } from '../dtos/response.dto';

export class DocumentRepository implements IDocumentRepository {
  private readonly http: IHttpClient;

  constructor(http: IHttpClient = defaultHttpClient) {
    this.http = http;
  }

  async uploadDocument(formData: FormData): Promise<ApiResponse<DocumentUploadResponse>> {
    return this.http.post<ApiResponse<DocumentUploadResponse>>('/v1/documents/upload', formData, {
      timeoutMs: 60000,
    });
  }

  async getDownloadUrl(
    id: string,
    ownershipToken?: string
  ): Promise<ApiResponse<DocumentDownloadResponse>> {
    return this.http.get<ApiResponse<DocumentDownloadResponse>>(`/v1/documents/${id}/download`, {
      ...(ownershipToken ? { ownershipToken, params: { ownership_token: ownershipToken } } : {}),
    });
  }

  async listRecordingAttachments(
    recordingId: string,
    ownershipToken?: string
  ): Promise<ApiResponse<RecordingAttachmentsResponse>> {
    return this.http.get<ApiResponse<RecordingAttachmentsResponse>>(
      `/v1/recordings/${recordingId}/attachments`,
      ownershipToken ? { ownershipToken } : undefined
    );
  }

  async attachNewDocument(
    recordingId: string,
    formData: FormData,
    ownershipToken?: string
  ): Promise<ApiResponse<RecordingAttachmentItem>> {
    return this.http.post<ApiResponse<RecordingAttachmentItem>>(
      `/v1/recordings/${recordingId}/attachments`,
      formData,
      {
        timeoutMs: 60000,
        ...(ownershipToken ? { ownershipToken } : {}),
      }
    );
  }

  async linkExistingDocument(
    recordingId: string,
    documentId: string
  ): Promise<ApiResponse<RecordingAttachmentItem>> {
    return this.http.post<ApiResponse<RecordingAttachmentItem>>(
      `/v1/recordings/${recordingId}/attachments/link`,
      { document_id: documentId }
    );
  }

  async detachDocument(
    recordingId: string,
    docId: string,
    ownershipToken?: string
  ): Promise<BaseResponse> {
    return this.http.delete<BaseResponse>(
      `/v1/recordings/${recordingId}/attachments/${docId}`,
      ownershipToken ? { ownershipToken } : undefined
    );
  }
}

export const documentRepository: IDocumentRepository = new DocumentRepository();
