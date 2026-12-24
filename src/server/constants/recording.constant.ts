/**
 * Recording and pipeline lifecycle constants.
 * Codified directly from youten-ai-core-api (internal/constants & internal/models).
 */

export const RecordingStatus = {
  PENDING: 'PENDING',
  QUEUED: 'QUEUED',
  VALIDATING: 'VALIDATING',
  EXTRACTING: 'EXTRACTING',
  TRANSCRIBING: 'TRANSCRIBING',
  SUMMARIZING: 'SUMMARIZING',
  INDEXING: 'INDEXING',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED',
} as const;

export type RecordingStatus = (typeof RecordingStatus)[keyof typeof RecordingStatus];

export const PipelineStageStatus = {
  PENDING: 'pending',
  COMPLETED: 'completed',
  FAILED: 'failed',
} as const;

export type PipelineStageStatus =
  (typeof PipelineStageStatus)[keyof typeof PipelineStageStatus];

export const PipelineErrorCode = {
  ERR_AUDIO_CORRUPT: 'ERR_AUDIO_CORRUPT',
  ERR_EXTRACTION_FAILED: 'ERR_EXTRACTION_FAILED',
  ERR_TRANSCRIPTION_FAILED: 'ERR_TRANSCRIPTION_FAILED',
  ERR_NO_SPEECH_DETECTED: 'ERR_NO_SPEECH_DETECTED',
  ERR_SUMMARIZATION_FAILED: 'ERR_SUMMARIZATION_FAILED',
  ERR_INDEXING_FAILED: 'ERR_INDEXING_FAILED',
  ERR_IMPORT_FETCH_FAILED: 'ERR_IMPORT_FETCH_FAILED',
  ERR_GDRIVE_ACCESS_DENIED: 'ERR_GDRIVE_ACCESS_DENIED',
  ERR_UNSUPPORTED_MEDIA_TYPE: 'ERR_UNSUPPORTED_MEDIA_TYPE',
  ERR_PIPELINE_TIMEOUT: 'ERR_PIPELINE_TIMEOUT',
} as const;

export type PipelineErrorCode = (typeof PipelineErrorCode)[keyof typeof PipelineErrorCode];

export const SourceType = {
  UPLOAD: 'UPLOAD',
  LINK: 'LINK',
  LIVE_RECORDING: 'LIVE_RECORDING',
  MEETING_BOT: 'MEETING_BOT',
} as const;

export type SourceType = (typeof SourceType)[keyof typeof SourceType];

export const BotProvider = {
  DISCORD: 'discord',
  GOOGLE_MEET: 'google_meet',
  MS_TEAMS: 'ms_teams',
  ZOOM: 'zoom',
} as const;

export type BotProvider = (typeof BotProvider)[keyof typeof BotProvider];

export const BotSessionStatus = {
  DISPATCHED: 'DISPATCHED',
  WAITING_ADMIT: 'WAITING_ADMIT',
  JOINED: 'JOINED',
  RECORDING: 'RECORDING',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED',
  CANCELLED: 'CANCELLED',
} as const;

export type BotSessionStatus = (typeof BotSessionStatus)[keyof typeof BotSessionStatus];

export const HighlightSource = {
  MANUAL: 'manual',
  AI: 'ai',
} as const;

export type HighlightSource = (typeof HighlightSource)[keyof typeof HighlightSource];

export const ExportFormat = {
  MARKDOWN: 'markdown',
  TXT: 'txt',
  JSON: 'json',
  PDF: 'pdf',
  DOCX: 'docx',
} as const;

export type ExportFormat = (typeof ExportFormat)[keyof typeof ExportFormat];

export const ChatRole = {
  USER: 'user',
  ASSISTANT: 'assistant',
} as const;

export type ChatRole = (typeof ChatRole)[keyof typeof ChatRole];

export const UserStatus = {
  PENDING: 'pending',
  ACTIVE: 'active',
  SUSPENDED: 'suspended',
} as const;

export type UserStatus = (typeof UserStatus)[keyof typeof UserStatus];

export const WaitlistStatus = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
} as const;

export type WaitlistStatus = (typeof WaitlistStatus)[keyof typeof WaitlistStatus];

export const RecordingSortBy = {
  TITLE: 'title',
  DURATION_SECONDS: 'duration_seconds',
  FILE_SIZE_BYTES: 'file_size_bytes',
  CREATED_AT: 'created_at',
} as const;

export type RecordingSortBy = (typeof RecordingSortBy)[keyof typeof RecordingSortBy];

export const SortOrder = {
  ASC: 'asc',
  DESC: 'desc',
} as const;

export type SortOrder = (typeof SortOrder)[keyof typeof SortOrder];

export const SseEvent = {
  PROGRESS: 'progress',
  TOKEN: 'token',
  DONE: 'done',
  ERROR: 'error',
} as const;

export type SseEvent = (typeof SseEvent)[keyof typeof SseEvent];

export const DomainLimits = {
  MAX_SUMMARY_VERSIONS: 5,
  DEFAULT_USER_DAILY_QUOTA: 5,
  DEFAULT_GUEST_DAILY_QUOTA: 1,
  GUEST_RETENTION_HOURS: 24,
  MAX_SEARCH_LIMIT: 50,
  DEFAULT_SEARCH_LIMIT: 10,
  MAX_BULK_CLAIM_TOKENS: 100,
  DEFAULT_SPEAKER_LABEL: 'Speaker 0',
} as const;

export const SupportedMediaExtensions = [
  '.mp3',
  '.wav',
  '.mp4',
  '.m4a',
  '.webm',
  '.ogg',
  '.mov',
] as const;

export type SupportedMediaExtension = (typeof SupportedMediaExtensions)[number];

export const SupportedMimeTypes = [
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/mp4',
  'video/mp4',
  'audio/m4a',
  'audio/x-m4a',
  'audio/webm',
  'video/webm',
  'audio/ogg',
  'video/quicktime',
] as const;

export type SupportedMimeType = (typeof SupportedMimeTypes)[number];

export const VisualCueType = {
  SLIDE_CHANGE: 'SLIDE_CHANGE',
  CODE_EDITOR: 'CODE_EDITOR',
  DIAGRAM: 'DIAGRAM',
  TERMINAL: 'TERMINAL',
  CHART: 'CHART',
  WHITEBOARD: 'WHITEBOARD',
  DOCUMENT: 'DOCUMENT',
  SCREEN_SHARE: 'SCREEN_SHARE',
  OTHER: 'OTHER',
} as const;

export type VisualCueType = (typeof VisualCueType)[keyof typeof VisualCueType];

export const LanguageOption = {
  AUTO: 'auto',
  ID: 'id',
  EN: 'en',
} as const;

export type LanguageOption = (typeof LanguageOption)[keyof typeof LanguageOption];

export const TargetAudiencePreset = {
  AUTO: '',
  DEV_TO_PM: 'Dev → PM',
  PM_TO_EXECUTIVE: 'PM → Executive',
  TECHNICAL_TO_BUSINESS: 'Technical → Business',
  CUSTOM: 'custom',
} as const;

export type TargetAudiencePreset = (typeof TargetAudiencePreset)[keyof typeof TargetAudiencePreset];

export const ItemType = {
  RECORDING: 'RECORDING',
  DOCUMENT: 'DOCUMENT',
} as const;

export type ItemType = (typeof ItemType)[keyof typeof ItemType];

export type ItemTypeFilter = 'ALL' | ItemType;

export const SupportedDocumentExtensions = [
  '.pdf',
  '.docx',
  '.txt',
  '.md',
] as const;

export type SupportedDocumentExtension = (typeof SupportedDocumentExtensions)[number];

export const SupportedDocumentMimeTypes = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
  'text/markdown',
  'text/x-markdown',
] as const;

export type SupportedDocumentMimeType = (typeof SupportedDocumentMimeTypes)[number];

export const DocumentLimits = {
  MAX_DOCUMENT_SIZE_MB: 20,
  GUEST_MAX_ATTACHMENT_SIZE_MB: 5,
  GUEST_MAX_ATTACHMENTS: 1,
} as const;

export const DocumentInProgressStatuses = [
  RecordingStatus.PENDING,
  RecordingStatus.QUEUED,
  RecordingStatus.VALIDATING,
  RecordingStatus.EXTRACTING,
  RecordingStatus.SUMMARIZING,
  RecordingStatus.INDEXING,
  'EMBEDDING',
] as const;

export function isDocumentInProgressStatus(status?: string | null): boolean {
  if (!status) return false;
  return (DocumentInProgressStatuses as readonly string[]).includes(status.toUpperCase());
}

export function getDocumentRoute(documentId: string, status?: string | null): string {
  return isDocumentInProgressStatus(status)
    ? `/documents/${documentId}/processing`
    : `/documents/${documentId}`;
}
