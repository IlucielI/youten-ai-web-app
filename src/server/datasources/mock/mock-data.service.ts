import {
  AuthResponse,
  AnonTokenResponse,
  UserProfileResponse,
  UserResponse,
  RegisterRequest,
  LoginRequest,
  RefreshTokenRequest,
  UpdateProfileRequest,
  ChangePasswordRequest,
  PresignUploadRequest,
  PresignUploadResponse,
  UploadRecordingRequest,
  RecordingUploadResponse,
  ImportURLRequest,
  RecordingDetailResponse,
  RecordingListItemDTO,
  RecordingFilterQuery,
  BulkClaimRequest,
  BulkClaimResponse,
  ShareToggleRequest,
  ShareToggleResponse,
  SharedRecordingResponse,
  RetryRecordingResponse,
  UpdateSpeakersRequest,
  UpdateSpeakersResponse,
  SummaryVersionResponse,
  RegenerateSummaryRequest,
  UpdateSummaryVersionRequest,
  CommentResponse,
  CreateCommentRequest,
  SemanticSearchQuery,
  SemanticSearchResponse,
  WorkspaceAskRequest,
  WorkspaceAskResponse,
  SpeakerDirectoryResponse,
  WaitlistRequest,
  WaitlistResponse,
  DispatchMeetingBotRequest,
  DispatchMeetingBotResponse,
  MeetingBotSessionStatusResponse,
  StopMeetingBotSessionResponse,
  CapabilitiesResponse,
  TemplateListResponse,
  FeedbackRequest,
  FeedbackResponse,
  FeedbackPresignRequest,
  FeedbackPresignResponse,
  UserAIUsageStatsQuery,
  UserAIUsageStatsResponse,
  AIUsageLogItemDTO,
} from '../../dtos';
import {
  RecordingStatus,
  SourceType,
  TemplateKey,
  WaitlistStatus,
  UserStatus,
  CustomerUserRole,
  CustomerUserPermission,
} from '../../constants';
import {
  mockUser,
  mockUserProfile,
  mockAuthResponse,
  mockAnonTokenResponse,
  mockRecordingDetail,
  mockRecordingListItems,
  mockComments,
  mockSearchResults,
  mockWorkspaceAskResponse,
  mockSpeakers,
  mockSummaryDto,
  mockMomStructuredData,
  mockOneOnOneStructuredData,
  mockInterviewStructuredData,
  mockTechReviewStructuredData,
  mockSalesDiscoveryStructuredData,
  mockDailyStandupStructuredData,
  mockGeneralStructuredData,
} from './fixtures';

/**
 * Stateful in-memory mock data store for BFF local development and testing.
 * Provides realistic mutations, query filtering, and contract compliance.
 */
export class MockDataService {
  private user: UserResponse = { ...mockUser };
  private userProfile: UserProfileResponse = { ...mockUserProfile };
  private recordings: RecordingDetailResponse[] = [{ ...mockRecordingDetail }];
  private listItems: RecordingListItemDTO[] = [...mockRecordingListItems];
  private comments: CommentResponse[] = JSON.parse(JSON.stringify(mockComments));
  private summaryVersions: Map<string, SummaryVersionResponse[]> = new Map();
  private waitlistApplicants: WaitlistResponse[] = [];
  private feedbacks: FeedbackResponse[] = [];

  constructor() {
    this.reset();
  }

  reset(): void {
    this.user = { ...mockUser };
    this.userProfile = { ...mockUserProfile };
    this.recordings = [{ ...mockRecordingDetail }];
    this.listItems = [...mockRecordingListItems];
    this.comments = JSON.parse(JSON.stringify(mockComments));
    this.waitlistApplicants = [];
    this.feedbacks = [];
    this.summaryVersions.clear();

    // Seed initial summary version for default mock recording
    const initialVersion: SummaryVersionResponse = {
      id: mockSummaryDto.id,
      version: 1,
      template_category: TemplateKey.MOM,
      custom_angle: mockSummaryDto.custom_angle,
      structured_data: mockMomStructuredData as unknown as Record<string, unknown>,
      markdown_content: mockSummaryDto.markdown_content,
      is_active: true,
      created_at: mockSummaryDto.created_at,
    };
    this.summaryVersions.set(mockRecordingDetail.id, [initialVersion]);
  }

  // --- Auth Handlers ---
  anonToken(): AnonTokenResponse {
    return {
      ...mockAnonTokenResponse,
      session_id: crypto.randomUUID(),
    };
  }

  register(payload: RegisterRequest): AuthResponse {
    this.user = {
      id: crypto.randomUUID(),
      email: payload.email,
      full_name: payload.full_name,
      status: UserStatus.ACTIVE,
      role_id: '11111111-1111-1111-1111-111111111111',
      role_code: CustomerUserRole.FREE,
      role_name: 'Free Member',
      permissions: [
        CustomerUserPermission.RECORDINGS_READ,
        CustomerUserPermission.RECORDINGS_CREATE,
        CustomerUserPermission.EXPORT_MARKDOWN,
      ],
      daily_quota: 5,
      daily_quota_override: null,
      email_verified: true,
      created_at: new Date().toISOString(),
    };
    this.userProfile = {
      ...this.user,
      quota_used_today: 0,
      quota_remaining: 5,
    };
    return {
      ...mockAuthResponse,
      user: this.user,
      claimed_recordings_count: payload.anon_token ? 1 : 0,
    };
  }

  login(payload: LoginRequest): AuthResponse {
    this.user = {
      ...this.user,
      email: payload.email,
    };
    this.userProfile = {
      ...this.userProfile,
      email: payload.email,
    };
    return {
      ...mockAuthResponse,
      user: this.user,
      claimed_recordings_count: payload.anon_token ? 1 : 0,
    };
  }

  refreshToken(payload: RefreshTokenRequest): AuthResponse {
    void payload;
    return {
      access_token: `mock-jwt-refreshed-${crypto.randomUUID()}`,
      refresh_token: `mock-refresh-${crypto.randomUUID()}`,
      token_type: 'Bearer',
      expires_in: 900,
      refresh_expires_in: 604800,
      user: this.user,
    };
  }

  getMe(): UserProfileResponse {
    return { ...this.userProfile };
  }

  updateProfile(payload: UpdateProfileRequest): UserResponse {
    this.user.full_name = payload.full_name;
    this.userProfile.full_name = payload.full_name;
    return { ...this.user };
  }

  changePassword(payload: ChangePasswordRequest): { success: boolean } {
    void payload;
    return { success: true };
  }

  // --- Recording Handlers ---
  presignUpload(payload: PresignUploadRequest): PresignUploadResponse {
    const objectKey = `recordings/${crypto.randomUUID()}/${payload.filename}`;
    return {
      upload_url: `https://mock-s3.youten.ai/bucket/${objectKey}?signature=mock-presigned-sig`,
      object_key: objectKey,
      filename: payload.filename,
    };
  }

  uploadRecording(payload: UploadRecordingRequest): RecordingUploadResponse {
    const id = crypto.randomUUID();
    const title = payload.title || payload.filename;
    const selectedTemplate = payload.template || TemplateKey.MOM;

    const newDetail: RecordingDetailResponse = {
      id,
      user_id: this.user.id,
      title,
      original_filename: payload.filename,
      file_size_bytes: 10485760,
      duration_seconds: 120.0,
      audio_url: `https://cdn.youten.ai/${payload.object_key}`,
      playback_url: `https://cdn.youten.ai/${payload.object_key}`,
      source_type: SourceType.UPLOAD,
      status: RecordingStatus.EXTRACTING,
      error_message: null,
      error_code: null,
      selected_template: selectedTemplate,
      detected_language: payload.source_language || payload.language || 'en',
      output_language: payload.output_language || payload.language || 'en',
      is_guest: false,
      consent_given: true,
      consent_version: 'v1.0',
      expires_at: null,
      analytics_data: null,
      segments: [],
      active_summary: null,
      chapters: [],
      highlights: [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const newListItem: RecordingListItemDTO = {
      id,
      title,
      original_filename: payload.filename,
      duration_seconds: 120.0,
      file_size_bytes: 10485760,
      source_type: SourceType.UPLOAD,
      status: RecordingStatus.EXTRACTING,
      selected_template: selectedTemplate,
      output_language: payload.language || 'en',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    this.recordings.unshift(newDetail);
    this.listItems.unshift(newListItem);

    return {
      id,
      title,
      original_filename: payload.filename,
      file_size_bytes: 10485760,
      status: RecordingStatus.EXTRACTING,
      selected_template: selectedTemplate,
      output_language: payload.language || 'en',
      is_guest: false,
      ownership_token: null,
      created_at: newDetail.created_at,
    };
  }

  importUrl(payload: ImportURLRequest): RecordingUploadResponse {
    const id = crypto.randomUUID();
    const title = payload.title || 'Imported Recording';
    const selectedTemplate = payload.template || TemplateKey.MOM;

    return {
      id,
      title,
      original_filename: 'imported_audio.mp3',
      file_size_bytes: 5242880,
      status: RecordingStatus.PENDING,
      selected_template: selectedTemplate,
      output_language: payload.output_language || payload.language || 'en',
      is_guest: false,
      ownership_token: null,
      created_at: new Date().toISOString(),
    };
  }

  getRecordingDetail(id: string): RecordingDetailResponse | null {
    const found = this.recordings.find((r) => r.id === id);
    return found ? { ...found } : null;
  }

  listRecordings(query: RecordingFilterQuery = {}): { items: RecordingListItemDTO[]; total: number } {
    let filtered = [...this.listItems];
    const { search, template, status, folder_id, page = 1, limit = 10 } = query;

    if (search) {
      const q = search.toLowerCase();
      filtered = filtered.filter((r) => r.title.toLowerCase().includes(q));
    }

    if (template) {
      filtered = filtered.filter((r) => r.selected_template === template);
    }

    if (status) {
      filtered = filtered.filter((r) => r.status === status);
    }

    if (folder_id) {
      filtered = filtered.filter((r) => r.folder_id === folder_id);
    }

    const startIndex = (page - 1) * limit;
    const items = filtered.slice(startIndex, startIndex + limit);

    return {
      items,
      total: filtered.length,
    };
  }

  deleteRecording(id: string): boolean {
    const initialLen = this.recordings.length;
    this.recordings = this.recordings.filter((r) => r.id !== id);
    this.listItems = this.listItems.filter((r) => r.id !== id);
    return this.recordings.length < initialLen;
  }

  claimRecording(id: string): { claimed: boolean } {
    const recording = this.recordings.find((r) => r.id === id);
    if (recording) {
      recording.is_guest = false;
      recording.user_id = this.user.id;
      return { claimed: true };
    }
    return { claimed: false };
  }

  claimBulkRecordings(payload: BulkClaimRequest): BulkClaimResponse {
    const claimedIds: string[] = [];
    for (const token of payload.tokens) {
      claimedIds.push(`rec-claimed-${token.slice(0, 8)}`);
    }
    return {
      claimed_count: claimedIds.length,
      recording_ids: claimedIds,
    };
  }

  toggleShare(id: string, payload: ShareToggleRequest): ShareToggleResponse {
    const isShareEnabled = payload.is_share_enabled;
    const token = isShareEnabled ? `share-${id.slice(0, 8)}-${Date.now()}` : null;
    return {
      is_share_enabled: isShareEnabled,
      share_token: token,
      share_url: token ? `https://youten.ai/share/${token}` : null,
    };
  }

  getSharedRecording(token: string): SharedRecordingResponse | null {
    void token;
    const base = this.recordings[0];
    if (!base) return null;

    return {
      id: base.id,
      title: base.title,
      duration_seconds: base.duration_seconds,
      audio_url: base.audio_url,
      playback_url: base.playback_url,
      selected_template: base.selected_template,
      output_language: base.output_language,
      active_summary: base.active_summary,
      segments: base.segments,
      chapters: base.chapters,
      highlights: base.highlights,
      created_at: base.created_at,
    };
  }

  retryRecording(id: string): RetryRecordingResponse {
    const recording = this.recordings.find((r) => r.id === id);
    if (recording) {
      recording.status = RecordingStatus.TRANSCRIBING;
      recording.error_message = null;
      recording.error_code = null;
    }
    return {
      id,
      status: RecordingStatus.TRANSCRIBING,
      stage: 'transcription',
      message: 'Pipeline processing resumed from failed stage without re-upload.',
      updated_at: new Date().toISOString(),
    };
  }

  updateSpeakers(id: string, payload: UpdateSpeakersRequest): UpdateSpeakersResponse {
    const recording = this.recordings.find((r) => r.id === id);
    let updatedCount = 0;

    if (recording) {
      for (const segment of recording.segments) {
        if (payload.speakers[segment.speaker_label]) {
          segment.speaker_name = payload.speakers[segment.speaker_label];
          updatedCount++;
        }
      }
    }

    return {
      updated_count: updatedCount,
      speakers: payload.speakers,
    };
  }

  // --- Summary Handlers ---
  regenerateSummary(recordingId: string, payload: RegenerateSummaryRequest): SummaryVersionResponse {
    const versions = this.summaryVersions.get(recordingId) || [];
    const nextVerNum = versions.length + 1;
    const template = (payload.template_category as TemplateKey) || TemplateKey.MOM;

    let structured: Record<string, unknown>;
    switch (template) {
      case TemplateKey.ONE_ON_ONE:
        structured = mockOneOnOneStructuredData as unknown as Record<string, unknown>;
        break;
      case TemplateKey.INTERVIEW:
        structured = mockInterviewStructuredData as unknown as Record<string, unknown>;
        break;
      case TemplateKey.TECH_REVIEW:
        structured = mockTechReviewStructuredData as unknown as Record<string, unknown>;
        break;
      case TemplateKey.SALES_DISCOVERY:
        structured = mockSalesDiscoveryStructuredData as unknown as Record<string, unknown>;
        break;
      case TemplateKey.DAILY_STANDUP:
        structured = mockDailyStandupStructuredData as unknown as Record<string, unknown>;
        break;
      case TemplateKey.GENERAL:
        structured = mockGeneralStructuredData as unknown as Record<string, unknown>;
        break;
      case TemplateKey.MOM:
      default:
        structured = mockMomStructuredData as unknown as Record<string, unknown>;
        break;
    }

    // Set previously active version to inactive
    versions.forEach((v) => {
      v.is_active = false;
    });

    const newVersion: SummaryVersionResponse = {
      id: crypto.randomUUID(),
      version: nextVerNum,
      template_category: template,
      custom_angle: payload.custom_angle ?? null,
      structured_data: structured,
      markdown_content: `# Regenerated Summary (v${nextVerNum})\n\nGenerated using template: **${template}**.`,
      is_active: true,
      created_at: new Date().toISOString(),
    };

    versions.push(newVersion);
    this.summaryVersions.set(recordingId, versions);

    // Update active summary in recording detail
    const rec = this.recordings.find((r) => r.id === recordingId);
    if (rec) {
      rec.active_summary = {
        id: newVersion.id,
        version: newVersion.version,
        template_category: newVersion.template_category,
        custom_angle: newVersion.custom_angle,
        structured_data: newVersion.structured_data,
        markdown_content: newVersion.markdown_content,
        is_active: true,
        created_at: newVersion.created_at,
        updated_at: newVersion.created_at,
      };
      rec.selected_template = template;
    }

    return newVersion;
  }

  listSummaryVersions(recordingId: string): SummaryVersionResponse[] {
    return this.summaryVersions.get(recordingId) || [];
  }

  activateSummaryVersion(recordingId: string, versionId: string): SummaryVersionResponse | null {
    const versions = this.summaryVersions.get(recordingId);
    if (!versions) return null;

    let activated: SummaryVersionResponse | null = null;
    versions.forEach((v) => {
      if (v.id === versionId) {
        v.is_active = true;
        activated = v;
      } else {
        v.is_active = false;
      }
    });

    if (activated) {
      const rec = this.recordings.find((r) => r.id === recordingId);
      if (rec) {
        rec.active_summary = {
          id: (activated as SummaryVersionResponse).id,
          version: (activated as SummaryVersionResponse).version,
          template_category: (activated as SummaryVersionResponse).template_category,
          custom_angle: (activated as SummaryVersionResponse).custom_angle,
          structured_data: (activated as SummaryVersionResponse).structured_data,
          markdown_content: (activated as SummaryVersionResponse).markdown_content,
          is_active: true,
          created_at: (activated as SummaryVersionResponse).created_at,
          updated_at: (activated as SummaryVersionResponse).created_at,
        };
      }
    }

    return activated;
  }

  updateSummaryVersion(
    recordingId: string,
    versionId: string,
    payload: UpdateSummaryVersionRequest
  ): SummaryVersionResponse | null {
    const versions = this.summaryVersions.get(recordingId);
    if (!versions) return null;

    const target = versions.find((v) => v.id === versionId);
    if (!target) return null;

    target.structured_data = payload.structured_data;
    if (payload.markdown_content !== undefined) {
      target.markdown_content = payload.markdown_content;
    }

    const rec = this.recordings.find((r) => r.id === recordingId);
    if (rec && rec.active_summary?.id === versionId) {
      rec.active_summary = {
        ...rec.active_summary,
        structured_data: target.structured_data,
        markdown_content: target.markdown_content,
        updated_at: new Date().toISOString(),
      };
    }

    return target;
  }

  // --- Comments Handlers ---
  createComment(recordingId: string, payload: CreateCommentRequest): CommentResponse {
    const newComment: CommentResponse = {
      id: crypto.randomUUID(),
      recording_id: recordingId,
      user_id: this.user.id,
      author_name: payload.author_name || this.user.full_name,
      timestamp_sec: payload.timestamp_sec,
      selected_text: payload.selected_text ?? null,
      comment_text: payload.comment_text,
      parent_id: payload.parent_id ?? null,
      replies: [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    if (payload.parent_id) {
      const parent = this.comments.find((c) => c.id === payload.parent_id);
      if (parent) {
        if (!parent.replies) {
          parent.replies = [];
        }
        parent.replies.push(newComment);
        return newComment;
      }
    }

    this.comments.push(newComment);
    return newComment;
  }

  listComments(recordingId: string): CommentResponse[] {
    return this.comments.filter((c) => c.recording_id === recordingId && !c.parent_id);
  }

  deleteComment(commentId: string): boolean {
    const initialLen = this.comments.length;
    this.comments = this.comments.filter((c) => c.id !== commentId);
    this.comments.forEach((c) => {
      if (c.replies) {
        c.replies = c.replies.filter((r) => r.id !== commentId);
      }
    });
    return this.comments.length < initialLen;
  }

  // --- Workspace Handlers ---
  semanticSearch(query: SemanticSearchQuery): SemanticSearchResponse {
    const limit = query.limit ?? 10;
    const results = mockSearchResults.slice(0, limit);
    return {
      query: query.q,
      count: results.length,
      results,
    };
  }

  askWorkspace(payload: WorkspaceAskRequest): WorkspaceAskResponse {
    return {
      answer: `Mock answer for question: "${payload.question}". ${mockWorkspaceAskResponse.answer}`,
      sources: mockWorkspaceAskResponse.sources,
    };
  }

  getSpeakers(): SpeakerDirectoryResponse {
    return {
      count: mockSpeakers.length,
      speakers: [...mockSpeakers],
    };
  }

  // --- Waitlist Handlers ---
  joinBotWaitlist(payload: WaitlistRequest): WaitlistResponse {
    const resp: WaitlistResponse = {
      email: payload.email,
      platform: payload.platform || 'google_meet',
      company_size: payload.company_size || '1-10',
      status: WaitlistStatus.PENDING,
      message: 'Successfully joined meeting voice bot beta waitlist',
    };
    this.waitlistApplicants.push(resp);
    return resp;
  }

  // --- Feedback Handlers ---
  submitFeedback(payload: FeedbackRequest): FeedbackResponse {
    if (payload.idempotency_key) {
      const existing = this.feedbacks.find((f) => f.idempotency_key === payload.idempotency_key);
      if (existing) {
        return existing;
      }
    }

    const resp: FeedbackResponse = {
      id: crypto.randomUUID(),
      title: payload.title,
      category: payload.category || 'general',
      rating: payload.rating ?? 5,
      message: payload.message,
      status: 'new',
      user_name: payload.user_name || null,
      user_email: payload.user_email || null,
      idempotency_key: payload.idempotency_key || null,
      attachments: payload.attachments || [],
      metadata: payload.metadata || {},
      created_at: new Date().toISOString(),
    };
    this.feedbacks.push(resp);
    return resp;
  }

  presignFeedbackUpload(payload: FeedbackPresignRequest): FeedbackPresignResponse {
    const id = crypto.randomUUID();
    const safeFilename = payload.filename.replace(/[^a-zA-Z0-9._-]/g, '_');
    const objectKey = `feedbacks/${id}/${safeFilename}`;
    return {
      upload_url: `https://mock-s3.youten.local/recordings/${objectKey}?uploadId=mock-upload`,
      object_key: objectKey,
      download_url: `https://mock-s3.youten.local/recordings/${objectKey}`,
      filename: payload.filename,
      content_type: payload.content_type,
      file_size_bytes: payload.file_size_bytes,
    };
  }

  // --- Meeting Bot Handlers ---
  private botSessions: Map<string, MeetingBotSessionStatusResponse> = new Map();

  getCapabilities(): CapabilitiesResponse {
    return {
      meeting_bot: {
        discord: 'available',
        google_meet: 'available',
        ms_teams: 'available',
        zoom: 'available',
      },
      default_max_file_size_mb: 100,
      guest_max_file_size_mb: 100,
      max_link_import_size_mb: 2048,
    };
  }

  dispatchMeetingBot(payload: DispatchMeetingBotRequest): DispatchMeetingBotResponse {
    const sessionId = '11111111-2222-3333-4444-555555555555';
    const recordingId = '22222222-3333-4444-5555-666666666666';
    const session: MeetingBotSessionStatusResponse = {
      session_id: sessionId,
      recording_id: recordingId,
      provider: payload.provider,
      status: 'RECORDING',
      meeting_url: payload.meeting_url,
      started_at: new Date().toISOString(),
      ended_at: null,
      error_message: null,
    };
    this.botSessions.set(sessionId, session);
    this.botSessions.set(recordingId, session);

    return {
      recording_id: recordingId,
      session_id: sessionId,
      provider: payload.provider,
      status: 'DISPATCHED',
      meeting_url: payload.meeting_url,
      message: 'Bot dispatched successfully',
    };
  }

  getMeetingBotStatus(id: string): MeetingBotSessionStatusResponse {
    const existing = this.botSessions.get(id);
    if (existing) {
      return existing;
    }
    return {
      session_id: id,
      recording_id: id,
      provider: 'google_meet',
      status: 'RECORDING',
      meeting_url: 'https://meet.google.com/abc-defg-hij',
      started_at: new Date().toISOString(),
      ended_at: null,
      error_message: null,
    };
  }

  stopMeetingBotSession(id: string): StopMeetingBotSessionResponse {
    const session = this.botSessions.get(id);
    if (session) {
      session.status = 'COMPLETED';
      session.ended_at = new Date().toISOString();
    }
    return {
      session_id: id,
      recording_id: session?.recording_id || id,
      status: 'COMPLETED',
      message: 'Bot leave command dispatched successfully',
    };
  }

  listTemplates(): TemplateListResponse {
    return {
      items: [
        {
          id: '1866eb24-298a-494b-a8e0-ed5f7680f2ae',
          category_key: 'MOM',
          name: 'Minutes of Meeting (MOM)',
          description: 'Ekstraksi agenda, daftar kehadiran, dinamika rapat, keputusan final, dan tabel action items ber-deadline.',
          is_active: true,
        },
        {
          id: '16589f63-1002-4840-aa24-ea6e9afe1dd5',
          category_key: '1_ON_1',
          name: '1-on-1 Performance & Growth',
          description: 'Penilaian sentimen energi/wellbeing, pencapaian kunci, hambatan operasional, dan rencana aksi pertumbuhan karier.',
          is_active: true,
        },
        {
          id: '700bd64a-a6c2-46c2-9480-97e7f52856d2',
          category_key: 'INTERVIEW',
          name: 'Technical & Behavioral Interview Scorecard',
          description: 'Evaluasi kompetensi berbasis metode STAR, sinyal positif, red flags, dan rekomendasi hiring.',
          is_active: true,
        },
        {
          id: 'da9b6223-a234-4274-a36c-73cdcee31521',
          category_key: 'TECH_REVIEW',
          name: 'Engineering RFC & Tech Review',
          description: 'Rangkuman tinjauan arsitektur sistem, catatan ADR, mitigasi risiko reliabilitas, dan degradasi latensi.',
          is_active: true,
        },
        {
          id: '6507e1b5-74c3-408f-bf30-fb42c3631e47',
          category_key: 'SALES_DISCOVERY',
          name: 'B2B Sales Discovery & MEDDPICC',
          description: 'Kualifikasi kesepakatan B2B berbasis MEDDPICC, Pain Points pelanggan, dan next steps penjualan.',
          is_active: true,
        },
        {
          id: '500e5e30-8532-4aa0-93f7-12128725bf3f',
          category_key: 'DAILY_STANDUP',
          name: 'Agile Daily Standup & Scrum',
          description: 'Papan status tim 3 kolom (Kemarin, Hari ini, Blockers P0/P1), dan tindak lanjut cepat.',
          is_active: true,
        },
        {
          id: '9597ba73-4ded-49fc-b669-0d5312a989a8',
          category_key: 'GENERAL',
          name: 'Executive Briefing & General Discussion',
          description: 'Sintesis memo naratif eksekutif bergaya Cornell Notes, poin kunci kuantitatif empiris, dan agenda tindak lanjut.',
          is_active: true,
        },
        {
          id: '9b595264-690f-4b87-93dc-e5e9fcbaf34e',
          category_key: 'PODCAST',
          name: 'Podcast & Talkshow',
          description: 'Show notes, guest overview, topic chapters with timestamps, actionable takeaways, dan golden quotes.',
          is_active: true,
        },
        {
          id: '989f449b-b0d7-41f3-8e85-ffadd5851ddb',
          category_key: 'LECTURE',
          name: 'Lecture, Class & Webinar',
          description: 'Lecture & webinar core summary, key concepts/theories, technical glossary, dan review questions.',
          is_active: true,
        },
        {
          id: '447e5ec9-f2ae-4ac2-8594-9fe8f512c293',
          category_key: 'MUSIC_LYRICS',
          name: 'Music Lyrics & Composition',
          description: 'Lyrics transcription segmented by song structure, emotional tone, dan core message.',
          is_active: true,
        },
        {
          id: '8a192f39-5e6b-4cc9-9b22-3095593523ba',
          category_key: 'RESEARCH_DEEPDIVE',
          name: 'Academic Research & Deep Dive',
          description: 'Synthesize literature reviews, methodology, and experimental results.',
          is_active: true,
        },
      ],
    };
  }

  getUserAIUsageStats(query?: UserAIUsageStatsQuery): UserAIUsageStatsResponse {
    const USD_TO_IDR_RATE = 16000;
    const page = Math.max(1, Number(query?.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query?.limit) || 10));
    const serviceFilter = query?.service_type?.trim().toUpperCase();

    const estimateCostUsd = (
      modelName: string,
      promptTokens: number,
      completionTokens: number,
      audioSeconds: number
    ): number => {
      switch (modelName) {
        case 'gpt-4o-mini':
          return Number(((promptTokens * 0.15 + completionTokens * 0.6) / 1_000_000).toFixed(6));
        case 'gpt-4o':
          return Number(((promptTokens * 2.5 + completionTokens * 10) / 1_000_000).toFixed(6));
        case 'whisper-1':
          return Number(((audioSeconds / 60) * 0.006).toFixed(6));
        case 'nova-2':
          return Number(((audioSeconds / 60) * 0.0043).toFixed(6));
        case 'text-embedding-3-small':
          return Number(((promptTokens * 0.02) / 1_000_000).toFixed(6));
        default:
          return 0;
      }
    };

    const rawItems: AIUsageLogItemDTO[] = [
      {
        id: 'usage-log-1',
        recording_id: mockRecordingDetail.id,
        recording_title: mockRecordingDetail.title || 'Q3 Product Roadmap Sync',
        service_type: 'SUMMARIZATION',
        provider: 'openai',
        model_name: 'gpt-4o-mini',
        prompt_tokens: 4250,
        completion_tokens: 1180,
        total_tokens: 5430,
        audio_seconds: 0,
        latency_ms: 1420,
        created_at: new Date(Date.now() - 1 * 3600 * 1000).toISOString(),
      },
      {
        id: 'usage-log-2',
        recording_id: mockRecordingDetail.id,
        recording_title: mockRecordingDetail.title || 'Q3 Product Roadmap Sync',
        service_type: 'STT',
        provider: 'openai',
        model_name: 'whisper-1',
        prompt_tokens: 0,
        completion_tokens: 0,
        total_tokens: 0,
        audio_seconds: 1845,
        latency_ms: 4850,
        created_at: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
      },
      {
        id: 'usage-log-3',
        recording_id: 'rec-2',
        recording_title: 'Weekly Engineering Standup',
        service_type: 'CHAT',
        provider: 'openai',
        model_name: 'gpt-4o',
        prompt_tokens: 3120,
        completion_tokens: 640,
        total_tokens: 3760,
        audio_seconds: 0,
        latency_ms: 980,
        created_at: new Date(Date.now() - 18 * 3600 * 1000).toISOString(),
      },
      {
        id: 'usage-log-4',
        recording_id: 'rec-2',
        recording_title: 'Weekly Engineering Standup',
        service_type: 'SUMMARIZATION',
        provider: 'openai',
        model_name: 'gpt-4o-mini',
        prompt_tokens: 2890,
        completion_tokens: 890,
        total_tokens: 3780,
        audio_seconds: 0,
        latency_ms: 1210,
        created_at: new Date(Date.now() - 26 * 3600 * 1000).toISOString(),
      },
      {
        id: 'usage-log-5',
        recording_id: 'rec-3',
        recording_title: 'Customer Discovery Interview #14',
        service_type: 'STT',
        provider: 'deepgram',
        model_name: 'nova-2',
        prompt_tokens: 0,
        completion_tokens: 0,
        total_tokens: 0,
        audio_seconds: 2640,
        latency_ms: 5300,
        created_at: new Date(Date.now() - 48 * 3600 * 1000).toISOString(),
      },
      {
        id: 'usage-log-6',
        recording_id: 'rec-3',
        recording_title: 'Customer Discovery Interview #14',
        service_type: 'EMBEDDING',
        provider: 'openai',
        model_name: 'text-embedding-3-small',
        prompt_tokens: 1540,
        completion_tokens: 0,
        total_tokens: 1540,
        audio_seconds: 0,
        latency_ms: 210,
        created_at: new Date(Date.now() - 49 * 3600 * 1000).toISOString(),
      },
    ];

    const allItems: AIUsageLogItemDTO[] = rawItems.map((item) => {
      const costUsd = estimateCostUsd(
        item.model_name,
        item.prompt_tokens,
        item.completion_tokens,
        item.audio_seconds
      );
      return {
        ...item,
        estimated_cost_usd: costUsd,
        estimated_cost_idr: Number((costUsd * USD_TO_IDR_RATE).toFixed(2)),
      };
    });

    const filteredItems = serviceFilter
      ? allItems.filter((item) => item.service_type.toUpperCase() === serviceFilter)
      : allItems;

    const totalItems = filteredItems.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / limit));
    const offset = (page - 1) * limit;
    const pagedItems = filteredItems.slice(offset, offset + limit);

    const summaryTotals = filteredItems.reduce(
      (acc, item) => ({
        total_prompt_tokens: acc.total_prompt_tokens + item.prompt_tokens,
        total_completion_tokens: acc.total_completion_tokens + item.completion_tokens,
        total_tokens: acc.total_tokens + item.total_tokens,
        total_audio_seconds: acc.total_audio_seconds + item.audio_seconds,
        total_requests: acc.total_requests + 1,
        estimated_cost_usd: acc.estimated_cost_usd + (item.estimated_cost_usd ?? 0),
        estimated_cost_idr: acc.estimated_cost_idr + (item.estimated_cost_idr ?? 0),
      }),
      {
        total_prompt_tokens: 0,
        total_completion_tokens: 0,
        total_tokens: 0,
        total_audio_seconds: 0,
        total_requests: 0,
        estimated_cost_usd: 0,
        estimated_cost_idr: 0,
      }
    );

    const summary: UserAIUsageStatsResponse['summary'] = {
      ...summaryTotals,
      estimated_cost_usd: Number(summaryTotals.estimated_cost_usd.toFixed(6)),
      estimated_cost_idr: Number(summaryTotals.estimated_cost_idr.toFixed(2)),
      currency_rate_usd_to_idr: USD_TO_IDR_RATE,
    };

    const breakdownMap = new Map<string, UserAIUsageStatsResponse['breakdown'][number]>();
    for (const item of filteredItems) {
      const key = `${item.service_type}::${item.model_name}`;
      const existing = breakdownMap.get(key) ?? {
        service_type: item.service_type,
        model_name: item.model_name,
        prompt_tokens: 0,
        completion_tokens: 0,
        total_tokens: 0,
        audio_seconds: 0,
        requests: 0,
        estimated_cost_usd: 0,
        estimated_cost_idr: 0,
      };
      existing.prompt_tokens += item.prompt_tokens;
      existing.completion_tokens += item.completion_tokens;
      existing.total_tokens += item.total_tokens;
      existing.audio_seconds += item.audio_seconds;
      existing.requests += 1;
      existing.estimated_cost_usd = Number(
        ((existing.estimated_cost_usd ?? 0) + (item.estimated_cost_usd ?? 0)).toFixed(6)
      );
      existing.estimated_cost_idr = Number(
        ((existing.estimated_cost_idr ?? 0) + (item.estimated_cost_idr ?? 0)).toFixed(2)
      );
      breakdownMap.set(key, existing);
    }

    const dailyMap = new Map<string, UserAIUsageStatsResponse['daily_trend'][number]>();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 24 * 3600 * 1000);
      const dateStr = d.toISOString().slice(0, 10);
      dailyMap.set(dateStr, {
        date: dateStr,
        prompt_tokens: 0,
        completion_tokens: 0,
        total_tokens: 0,
        audio_seconds: 0,
        requests: 0,
        estimated_cost_usd: 0,
        estimated_cost_idr: 0,
      });
    }
    for (const item of filteredItems) {
      const dateStr = item.created_at.slice(0, 10);
      const entry = dailyMap.get(dateStr) ?? {
        date: dateStr,
        prompt_tokens: 0,
        completion_tokens: 0,
        total_tokens: 0,
        audio_seconds: 0,
        requests: 0,
        estimated_cost_usd: 0,
        estimated_cost_idr: 0,
      };
      entry.prompt_tokens += item.prompt_tokens;
      entry.completion_tokens += item.completion_tokens;
      entry.total_tokens += item.total_tokens;
      entry.audio_seconds += item.audio_seconds;
      entry.requests += 1;
      entry.estimated_cost_usd = Number(
        ((entry.estimated_cost_usd ?? 0) + (item.estimated_cost_usd ?? 0)).toFixed(6)
      );
      entry.estimated_cost_idr = Number(
        ((entry.estimated_cost_idr ?? 0) + (item.estimated_cost_idr ?? 0)).toFixed(2)
      );
      dailyMap.set(dateStr, entry);
    }

    const daily_trend = Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date));

    return {
      summary,
      daily_trend,
      breakdown: Array.from(breakdownMap.values()),
      items: pagedItems,
      pagination: {
        page,
        limit,
        total_items: totalItems,
        total_pages: totalPages,
      },
    };
  }
}

/**
 * Singleton mock data service instance.
 */
export const mockDataService = new MockDataService();
