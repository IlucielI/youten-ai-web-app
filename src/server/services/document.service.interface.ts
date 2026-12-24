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

export interface IDocumentService {
  uploadDocument(formData: FormData): Promise<ApiResponse<DocumentUploadResponse>>;
  listDocuments(query?: RecordingFilterQuery): Promise<PaginatedResponse<RecordingListItem>>;
  getDocumentDetail(
    id: string,
    ownershipToken?: string
  ): Promise<ApiResponse<RecordingDetailResponse>>;
  deleteDocument(id: string, ownershipToken?: string): Promise<BaseResponse>;
  retryDocument(
    id: string,
    ownershipToken?: string
  ): Promise<ApiResponse<RetryRecordingResponse>>;
  moveDocumentFolder(
    id: string,
    folderId: string | null,
    workspaceId?: string | null
  ): Promise<BaseResponse>;
  toggleShare(
    id: string,
    payload: ShareToggleRequest,
    ownershipToken?: string
  ): Promise<ApiResponse<ShareToggleResponse>>;
  regenerateSummary(
    id: string,
    payload: RegenerateSummaryRequest,
    ownershipToken?: string
  ): Promise<ApiResponse<SummaryVersionResponse>>;
  listSummaryVersions(
    id: string,
    ownershipToken?: string
  ): Promise<ApiResponse<SummaryVersionResponse[]>>;
  activateSummaryVersion(
    id: string,
    versionId: string,
    ownershipToken?: string
  ): Promise<ApiResponse<SummaryVersionResponse>>;
  updateSummaryVersion(
    id: string,
    versionId: string,
    payload: UpdateSummaryVersionRequest,
    ownershipToken?: string
  ): Promise<ApiResponse<SummaryVersionResponse>>;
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
