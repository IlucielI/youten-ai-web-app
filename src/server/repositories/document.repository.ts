import { IDocumentRepository } from './document.repository.interface';
import { IHttpClient, HttpRequestOptions, httpClient as defaultHttpClient } from '../datasources/http';
import { MockDataService, mockDataService as defaultMockDataService } from '../datasources/mock';
import { env } from '../config';
import { ResponseCode, ResponseStatus } from '../constants';
import { NotFoundError } from '../errors/app.error';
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
import { RegenerateSummaryRequest, SummaryVersionResponse } from '../dtos/summary.dto';
import { ApiResponse, BaseResponse, PaginatedResponse } from '../dtos/response.dto';

export class DocumentRepository implements IDocumentRepository {
  private readonly http: IHttpClient;
  private readonly mock: MockDataService;
  private readonly useMock: boolean;

  constructor(
    http: IHttpClient = defaultHttpClient,
    mock: MockDataService = defaultMockDataService,
    useMock: boolean = env.MOCK_CORE_API || env.USE_MOCK_DATA
  ) {
    this.http = http;
    this.mock = mock;
    this.useMock = useMock;
  }

  private buildOwnershipOptions<T>(
    ownershipToken?: string,
    extra?: Omit<HttpRequestOptions<T>, 'ownershipToken'>
  ): HttpRequestOptions<T> | undefined {
    if (!ownershipToken && !extra) {
      return undefined;
    }
    return {
      ...extra,
      ...(ownershipToken ? { ownershipToken } : {}),
    };
  }

  private successResponse<T>(data: T, message: string): ApiResponse<T> {
    return {
      status: ResponseStatus.SUCCESS,
      code: ResponseCode.SUCCESS,
      message,
      data,
      timestamp: new Date().toISOString(),
    };
  }

  private baseSuccessResponse(message: string): BaseResponse {
    return {
      status: ResponseStatus.SUCCESS,
      code: ResponseCode.SUCCESS,
      message,
      timestamp: new Date().toISOString(),
    };
  }

  async uploadDocument(formData: FormData): Promise<ApiResponse<DocumentUploadResponse>> {
    return this.http.post<ApiResponse<DocumentUploadResponse>>('/v1/documents/upload', formData, {
      timeoutMs: 60000,
    });
  }

  async listDocuments(query?: RecordingFilterQuery): Promise<PaginatedResponse<RecordingListItem>> {
    if (this.useMock) {
      const { items, total } = this.mock.listRecordings(query);
      const page = query?.page ?? 1;
      const limit = query?.limit ?? 10;
      const totalPages = Math.ceil(total / limit) || 1;
      return {
        status: ResponseStatus.SUCCESS,
        code: ResponseCode.SUCCESS,
        message: 'Documents listed successfully',
        data: items,
        pagination: {
          page,
          limit,
          totalItems: total,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
        timestamp: new Date().toISOString(),
      };
    }

    const params: Record<string, string | number | undefined> = {};
    if (query?.page) params.page = query.page;
    if (query?.limit) params.limit = query.limit;
    if (query?.search) params.search = query.search;
    if (query?.template) params.template = query.template;
    if (query?.status) params.status = query.status;
    if (query?.folder_id) params.folder_id = query.folder_id;
    if (query?.workspace_id) params.workspace_id = query.workspace_id;
    if (query?.item_type) params.item_type = query.item_type;
    if (query?.sort_by) params.sort_by = query.sort_by;
    if (query?.sort_order) params.sort_order = query.sort_order;

    return this.http.get<PaginatedResponse<RecordingListItem>>('/v1/documents', { params });
  }

  async getDocumentDetail(
    id: string,
    ownershipToken?: string
  ): Promise<ApiResponse<RecordingDetailResponse>> {
    if (this.useMock) {
      const data = this.mock.getRecordingDetail(id);
      if (!data) {
        throw new NotFoundError(`Document with id ${id} not found`);
      }
      return this.successResponse(data, 'Document detail retrieved successfully');
    }

    return this.http.get<ApiResponse<RecordingDetailResponse>>(
      `/v1/documents/${encodeURIComponent(id)}`,
      this.buildOwnershipOptions(ownershipToken)
    );
  }

  async deleteDocument(id: string, ownershipToken?: string): Promise<BaseResponse> {
    if (this.useMock) {
      this.mock.deleteRecording(id);
      return this.baseSuccessResponse('Document deleted successfully');
    }

    return this.http.delete<BaseResponse>(
      `/v1/documents/${encodeURIComponent(id)}`,
      this.buildOwnershipOptions(ownershipToken)
    );
  }

  async retryDocument(
    id: string,
    ownershipToken?: string
  ): Promise<ApiResponse<RetryRecordingResponse>> {
    if (this.useMock) {
      const data = this.mock.retryRecording(id);
      return this.successResponse(data, 'Document pipeline retry initiated');
    }

    return this.http.post<ApiResponse<RetryRecordingResponse>>(
      `/v1/documents/${encodeURIComponent(id)}/retry`,
      undefined,
      this.buildOwnershipOptions(ownershipToken)
    );
  }

  async moveDocumentFolder(
    id: string,
    folderId: string | null,
    workspaceId?: string | null
  ): Promise<BaseResponse> {
    if (this.useMock) {
      return this.baseSuccessResponse('Document folder updated successfully');
    }

    const payload: { folder_id: string | null; workspace_id?: string | null } = {
      folder_id: folderId,
    };
    if (workspaceId !== undefined) {
      payload.workspace_id = workspaceId;
    }
    return this.http.patch<BaseResponse>(
      `/v1/documents/${encodeURIComponent(id)}/folder`,
      payload
    );
  }

  async toggleShare(
    id: string,
    payload: ShareToggleRequest,
    ownershipToken?: string
  ): Promise<ApiResponse<ShareToggleResponse>> {
    if (this.useMock) {
      const data = this.mock.toggleShare(id, payload);
      return this.successResponse(data, 'Share status updated successfully');
    }

    return this.http.post<ApiResponse<ShareToggleResponse>>(
      `/v1/documents/${encodeURIComponent(id)}/share`,
      payload,
      this.buildOwnershipOptions(ownershipToken)
    );
  }

  async regenerateSummary(
    id: string,
    payload: RegenerateSummaryRequest,
    ownershipToken?: string
  ): Promise<ApiResponse<SummaryVersionResponse>> {
    if (this.useMock) {
      const data = this.mock.regenerateSummary(id, payload);
      return this.successResponse(data, 'Summary regenerated successfully');
    }

    return this.http.post<ApiResponse<SummaryVersionResponse>>(
      `/v1/documents/${encodeURIComponent(id)}/regenerate`,
      payload,
      this.buildOwnershipOptions(ownershipToken, { timeoutMs: 120000 })
    );
  }

  async getDownloadUrl(
    id: string,
    ownershipToken?: string
  ): Promise<ApiResponse<DocumentDownloadResponse>> {
    return this.http.get<ApiResponse<DocumentDownloadResponse>>(
      `/v1/documents/${encodeURIComponent(id)}/download`,
      {
        ...(ownershipToken ? { ownershipToken, params: { ownership_token: ownershipToken } } : {}),
      }
    );
  }

  async listRecordingAttachments(
    recordingId: string,
    ownershipToken?: string
  ): Promise<ApiResponse<RecordingAttachmentsResponse>> {
    return this.http.get<ApiResponse<RecordingAttachmentsResponse>>(
      `/v1/recordings/${encodeURIComponent(recordingId)}/attachments`,
      ownershipToken ? { ownershipToken } : undefined
    );
  }

  async attachNewDocument(
    recordingId: string,
    formData: FormData,
    ownershipToken?: string
  ): Promise<ApiResponse<RecordingAttachmentItem>> {
    return this.http.post<ApiResponse<RecordingAttachmentItem>>(
      `/v1/recordings/${encodeURIComponent(recordingId)}/attachments`,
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
      `/v1/recordings/${encodeURIComponent(recordingId)}/attachments/link`,
      { document_id: documentId }
    );
  }

  async detachDocument(
    recordingId: string,
    docId: string,
    ownershipToken?: string
  ): Promise<BaseResponse> {
    return this.http.delete<BaseResponse>(
      `/v1/recordings/${encodeURIComponent(recordingId)}/attachments/${encodeURIComponent(docId)}`,
      ownershipToken ? { ownershipToken } : undefined
    );
  }
}

export const documentRepository: IDocumentRepository = new DocumentRepository();
