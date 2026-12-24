import { apiFetch, apiFetchData } from './api-client';
import { OWNERSHIP_TOKEN_HEADER } from '@/server/constants';
import type {
  DocumentUploadResponse,
  DocumentDownloadResponse,
  RecordingAttachmentItem,
  RecordingAttachmentsResponse,
  UploadDocumentParams,
  AttachNewDocumentParams,
} from '@/server/dtos/document.dto';
import type {
  RecordingFilterQuery,
  RecordingListResponse,
  RetryRecordingResponse,
  ShareToggleResponse,
} from '@/server/dtos/recording.dto';
import type { RecordingDetailDto } from '@/server/schemas/recording.schema';
import type { ChatMessageResponseDto } from '@/server/schemas/chat.schema';
import type { SummaryVersionResponse } from '@/server/dtos/summary.dto';
import type { BaseResponse } from '@/server/dtos/response.dto';

function ownershipHeaders(ownershipToken?: string): Record<string, string> | undefined {
  return ownershipToken ? { [OWNERSHIP_TOKEN_HEADER]: ownershipToken } : undefined;
}

function buildFilterSearchParams(query?: RecordingFilterQuery): string {
  const params = new URLSearchParams();
  if (query?.page) params.set('page', String(query.page));
  if (query?.limit) params.set('limit', String(query.limit));
  if (query?.search) params.set('search', query.search);
  if (query?.status) params.set('status', query.status);
  if (query?.template) params.set('template', query.template);
  if (query?.folder_id) params.set('folder_id', query.folder_id);
  if (query?.workspace_id) params.set('workspace_id', query.workspace_id);
  if (query?.item_type) params.set('item_type', query.item_type);
  if (query?.sort_by) params.set('sort_by', query.sort_by);
  if (query?.sort_order) params.set('sort_order', query.sort_order);
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export async function uploadDocument(
  params: UploadDocumentParams
): Promise<DocumentUploadResponse> {
  const formData = new FormData();
  formData.append('file', params.file);
  if (params.folder_id) formData.append('folder_id', params.folder_id);
  if (params.title) formData.append('title', params.title);
  if (params.selected_template) formData.append('selected_template', params.selected_template);
  if (params.output_language) formData.append('output_language', params.output_language);

  return apiFetchData<DocumentUploadResponse>('/api/documents/upload', {
    method: 'POST',
    body: formData,
  });
}

export async function listDocuments(
  query?: RecordingFilterQuery
): Promise<RecordingListResponse> {
  return apiFetchData<RecordingListResponse>(`/api/documents${buildFilterSearchParams(query)}`);
}

export async function getDocumentDetail(
  documentId: string,
  ownershipToken?: string
): Promise<RecordingDetailDto> {
  return apiFetchData<RecordingDetailDto>(`/api/documents/${documentId}`, {
    headers: ownershipHeaders(ownershipToken),
  });
}

export async function deleteDocument(
  documentId: string,
  ownershipToken?: string
): Promise<void> {
  await apiFetch<BaseResponse>(`/api/documents/${documentId}`, {
    method: 'DELETE',
    headers: ownershipHeaders(ownershipToken),
  });
}

export async function retryDocument(
  documentId: string,
  ownershipToken?: string
): Promise<RetryRecordingResponse> {
  return apiFetchData<RetryRecordingResponse>(`/api/documents/${documentId}/retry`, {
    method: 'POST',
    headers: ownershipHeaders(ownershipToken),
    body: JSON.stringify(ownershipToken ? { ownership_token: ownershipToken } : {}),
  });
}

export async function moveDocumentFolder(
  documentId: string,
  folderId: string | null,
  workspaceId?: string | null
): Promise<void> {
  const payload: { folder_id: string | null; workspace_id?: string | null } = {
    folder_id: folderId,
  };
  if (workspaceId !== undefined) {
    payload.workspace_id = workspaceId;
  }
  await apiFetch<BaseResponse>(`/api/documents/${documentId}/folder`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function toggleDocumentShare(
  documentId: string,
  enable: boolean,
  ownershipToken?: string
): Promise<ShareToggleResponse> {
  return apiFetchData<ShareToggleResponse>(`/api/documents/${documentId}/share`, {
    method: 'POST',
    headers: ownershipHeaders(ownershipToken),
    body: JSON.stringify({ is_share_enabled: enable }),
  });
}

export async function regenerateDocumentSummary(
  documentId: string,
  payload: {
    template_category: string;
    custom_angle?: string;
    output_language?: string;
    target_audience?: string;
    ownership_token?: string;
  },
  ownershipToken?: string
): Promise<SummaryVersionResponse> {
  return apiFetchData<SummaryVersionResponse>(`/api/documents/${documentId}/regenerate`, {
    method: 'POST',
    headers: ownershipHeaders(ownershipToken),
    body: JSON.stringify(payload),
  });
}

export async function getDocumentChatHistory(
  documentId: string,
  sessionId: string,
  ownershipToken?: string
): Promise<ChatMessageResponseDto[]> {
  const data = await apiFetchData<ChatMessageResponseDto[]>(
    `/api/documents/${documentId}/chat?session_id=${encodeURIComponent(sessionId)}`,
    { headers: ownershipHeaders(ownershipToken) }
  );
  return Array.isArray(data) ? data : [];
}

export async function listDocumentSummaries(
  documentId: string,
  ownershipToken?: string
): Promise<SummaryVersionResponse[]> {
  const data = await apiFetchData<SummaryVersionResponse[]>(
    `/api/documents/${documentId}/summaries`,
    { headers: ownershipHeaders(ownershipToken) }
  );
  return Array.isArray(data) ? data : [];
}

export async function activateDocumentSummary(
  documentId: string,
  versionId: string,
  ownershipToken?: string
): Promise<SummaryVersionResponse> {
  return apiFetchData<SummaryVersionResponse>(
    `/api/documents/${documentId}/summaries/${versionId}/activate`,
    {
      method: 'PATCH',
      headers: ownershipHeaders(ownershipToken),
    }
  );
}

export async function updateDocumentSummary(
  documentId: string,
  versionId: string,
  payload: {
    structured_data: Record<string, unknown>;
    markdown_content?: string;
    ownership_token?: string;
  },
  ownershipToken?: string
): Promise<SummaryVersionResponse> {
  return apiFetchData<SummaryVersionResponse>(
    `/api/documents/${documentId}/summaries/${versionId}`,
    {
      method: 'PATCH',
      headers: ownershipHeaders(ownershipToken),
      body: JSON.stringify(payload),
    }
  );
}

export async function getDocumentDownloadUrl(
  documentId: string,
  ownershipToken?: string
): Promise<DocumentDownloadResponse> {
  const qs = ownershipToken
    ? `?ownership_token=${encodeURIComponent(ownershipToken)}`
    : '';
  return apiFetchData<DocumentDownloadResponse>(`/api/documents/${documentId}/download${qs}`, {
    ...(ownershipToken ? { headers: { 'x-ownership-token': ownershipToken } } : {}),
  });
}

export async function listRecordingAttachments(
  recordingId: string,
  ownershipToken?: string
): Promise<RecordingAttachmentItem[]> {
  const data = await apiFetchData<RecordingAttachmentsResponse>(
    `/api/recordings/${recordingId}/attachments`,
    ownershipToken ? { headers: { 'x-ownership-token': ownershipToken } } : undefined
  );
  return Array.isArray(data?.attachments) ? data.attachments : [];
}

export async function attachNewDocument(
  recordingId: string,
  params: AttachNewDocumentParams
): Promise<RecordingAttachmentItem> {
  const formData = new FormData();
  formData.append('file', params.file);
  if (params.title) formData.append('title', params.title);
  if (params.output_language) formData.append('output_language', params.output_language);
  if (params.ownership_token) formData.append('ownership_token', params.ownership_token);

  return apiFetchData<RecordingAttachmentItem>(`/api/recordings/${recordingId}/attachments`, {
    method: 'POST',
    body: formData,
    ...(params.ownership_token
      ? { headers: { 'x-ownership-token': params.ownership_token } }
      : {}),
  });
}

export async function linkExistingDocument(
  recordingId: string,
  documentId: string
): Promise<RecordingAttachmentItem> {
  return apiFetchData<RecordingAttachmentItem>(`/api/recordings/${recordingId}/attachments/link`, {
    method: 'POST',
    body: JSON.stringify({ document_id: documentId }),
  });
}

export async function detachDocument(
  recordingId: string,
  docId: string,
  ownershipToken?: string
): Promise<void> {
  await apiFetch<BaseResponse>(`/api/recordings/${recordingId}/attachments/${docId}`, {
    method: 'DELETE',
    ...(ownershipToken ? { headers: { 'x-ownership-token': ownershipToken } } : {}),
  });
}

export async function listRecordings(
  query?: RecordingFilterQuery
): Promise<RecordingListResponse> {
  return apiFetchData<RecordingListResponse>(`/api/recordings${buildFilterSearchParams(query)}`);
}
