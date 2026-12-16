import {
  RegenerateSummaryRequest,
  SummaryVersionResponse,
  UpdateSummaryVersionRequest,
} from '../dtos';
import { ApiResponse } from '../dtos/response.dto';

export interface ISummaryRepository {
  regenerateSummary(
    recordingId: string,
    payload: RegenerateSummaryRequest
  ): Promise<ApiResponse<SummaryVersionResponse>>;
  listSummaryVersions(
    recordingId: string,
    ownershipToken?: string
  ): Promise<ApiResponse<SummaryVersionResponse[]>>;
  activateSummaryVersion(
    recordingId: string,
    versionId: string,
    ownershipToken?: string
  ): Promise<ApiResponse<SummaryVersionResponse>>;
  updateSummaryVersion(
    recordingId: string,
    versionId: string,
    payload: UpdateSummaryVersionRequest,
    ownershipToken?: string
  ): Promise<ApiResponse<SummaryVersionResponse>>;
}
