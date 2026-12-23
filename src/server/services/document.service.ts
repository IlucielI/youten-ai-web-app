import { IDocumentService } from './document.service.interface';
import { IDocumentRepository } from '../repositories/document.repository.interface';
import { documentRepository as defaultDocumentRepository } from '../repositories/document.repository';
import {
  DocumentUploadResponse,
  DocumentDownloadResponse,
  RecordingAttachmentsResponse,
  RecordingAttachmentItem,
} from '../dtos/document.dto';
import { ApiResponse, BaseResponse } from '../dtos/response.dto';

export class DocumentService implements IDocumentService {
  constructor(
    private readonly documentRepo: IDocumentRepository = defaultDocumentRepository
  ) {}

  async uploadDocument(formData: FormData): Promise<ApiResponse<DocumentUploadResponse>> {
    return this.documentRepo.uploadDocument(formData);
  }

  async getDownloadUrl(
    id: string,
    ownershipToken?: string
  ): Promise<ApiResponse<DocumentDownloadResponse>> {
    return this.documentRepo.getDownloadUrl(id, ownershipToken);
  }

  async listRecordingAttachments(
    recordingId: string,
    ownershipToken?: string
  ): Promise<ApiResponse<RecordingAttachmentsResponse>> {
    return this.documentRepo.listRecordingAttachments(recordingId, ownershipToken);
  }

  async attachNewDocument(
    recordingId: string,
    formData: FormData,
    ownershipToken?: string
  ): Promise<ApiResponse<RecordingAttachmentItem>> {
    return this.documentRepo.attachNewDocument(recordingId, formData, ownershipToken);
  }

  async linkExistingDocument(
    recordingId: string,
    documentId: string
  ): Promise<ApiResponse<RecordingAttachmentItem>> {
    return this.documentRepo.linkExistingDocument(recordingId, documentId);
  }

  async detachDocument(
    recordingId: string,
    docId: string,
    ownershipToken?: string
  ): Promise<BaseResponse> {
    return this.documentRepo.detachDocument(recordingId, docId, ownershipToken);
  }
}

export const documentService: IDocumentService = new DocumentService();
