import { IDocumentService } from './document.service.interface';
import { IDocumentRepository } from '../repositories/document.repository.interface';
import { documentRepository as defaultDocumentRepository } from '../repositories/document.repository';
import { ISummaryRepository } from '../repositories/summary.repository.interface';
import { summaryRepository as defaultSummaryRepository } from '../repositories/summary.repository';
import {
  DocumentUploadResponse,
  DocumentDownloadResponse,
  RecordingAttachmentsResponse,
  RecordingAttachmentItem,
} from '../dtos/document.dto';
import {
  RecordingDetailResponse,
  RecordingFilterQuery,
  RecordingListItem,
  RetryRecordingResponse,
  ShareToggleRequest,
  ShareToggleResponse,
} from '../dtos/recording.dto';
import {
  RegenerateSummaryRequest,
  SummaryVersionResponse,
  UpdateSummaryVersionRequest,
} from '../dtos/summary.dto';
import { ApiResponse, BaseResponse, PaginatedResponse } from '../dtos/response.dto';

export class DocumentService implements IDocumentService {
  constructor(
    private readonly documentRepo: IDocumentRepository = defaultDocumentRepository,
    private readonly summaryRepo: ISummaryRepository = defaultSummaryRepository
  ) {}

  async uploadDocument(formData: FormData): Promise<ApiResponse<DocumentUploadResponse>> {
    return this.documentRepo.uploadDocument(formData);
  }

  async listDocuments(query?: RecordingFilterQuery): Promise<PaginatedResponse<RecordingListItem>> {
    return this.documentRepo.listDocuments(query);
  }

  async getDocumentDetail(
    id: string,
    ownershipToken?: string
  ): Promise<ApiResponse<RecordingDetailResponse>> {
    return this.documentRepo.getDocumentDetail(id, ownershipToken);
  }

  async deleteDocument(id: string, ownershipToken?: string): Promise<BaseResponse> {
    return this.documentRepo.deleteDocument(id, ownershipToken);
  }

  async retryDocument(
    id: string,
    ownershipToken?: string
  ): Promise<ApiResponse<RetryRecordingResponse>> {
    return this.documentRepo.retryDocument(id, ownershipToken);
  }

  async moveDocumentFolder(
    id: string,
    folderId: string | null,
    workspaceId?: string | null
  ): Promise<BaseResponse> {
    return this.documentRepo.moveDocumentFolder(id, folderId, workspaceId);
  }

  async toggleShare(
    id: string,
    payload: ShareToggleRequest,
    ownershipToken?: string
  ): Promise<ApiResponse<ShareToggleResponse>> {
    return this.documentRepo.toggleShare(id, payload, ownershipToken);
  }

  async regenerateSummary(
    id: string,
    payload: RegenerateSummaryRequest,
    ownershipToken?: string
  ): Promise<ApiResponse<SummaryVersionResponse>> {
    return this.documentRepo.regenerateSummary(id, payload, ownershipToken);
  }

  async listSummaryVersions(
    id: string,
    ownershipToken?: string
  ): Promise<ApiResponse<SummaryVersionResponse[]>> {
    return this.summaryRepo.listSummaryVersions(id, ownershipToken);
  }

  async activateSummaryVersion(
    id: string,
    versionId: string,
    ownershipToken?: string
  ): Promise<ApiResponse<SummaryVersionResponse>> {
    return this.summaryRepo.activateSummaryVersion(id, versionId, ownershipToken);
  }

  async updateSummaryVersion(
    id: string,
    versionId: string,
    payload: UpdateSummaryVersionRequest,
    ownershipToken?: string
  ): Promise<ApiResponse<SummaryVersionResponse>> {
    return this.summaryRepo.updateSummaryVersion(id, versionId, payload, ownershipToken);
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
