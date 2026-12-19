import { env } from '@/server/config/env';
import type { LegalDocType, LegalDocumentDTO } from '@/server/dtos/legal.dto';

const LEGAL_DOC_TYPE_MAP: Record<string, LegalDocType> = {
  privacy_policy: 'privacy_policy',
  privacy: 'privacy_policy',
  terms_of_service: 'terms_of_service',
  terms: 'terms_of_service',
};

/**
 * Resolves a route/query legal document type alias into a canonical LegalDocType.
 */
export function resolveLegalDocType(rawType: string): LegalDocType | null {
  if (!rawType) return null;
  return LEGAL_DOC_TYPE_MAP[rawType.trim().toLowerCase()] ?? null;
}

const FALLBACK_UPDATED_AT = '2026-01-01T00:00:00Z';

const FALLBACK_LEGAL_DOCUMENTS: Record<LegalDocType, LegalDocumentDTO> = {
  privacy_policy: {
    id: 'fallback-privacy-policy',
    doc_type: 'privacy_policy',
    title: 'Privacy Policy',
    version: '1.0.0',
    is_published: true,
    updated_at: FALLBACK_UPDATED_AT,
    content_markdown: `# Privacy Policy

Effective Date: January 1, 2026

Youten AI ("we", "our", or "us") is committed to protecting your privacy and handling your personal and organizational data with transparency and security.

## 1. Information We Collect

- **Account Information**: Name, email address, and workspace membership details provided when you register or sign in.
- **Audio, Video & Transcripts**: Recordings you upload, import, or capture via meeting bots, together with generated transcripts, speaker labels, and AI summaries.
- **Google Calendar Integration (Read-Only)**: When you connect Google Calendar, we request the \`https://www.googleapis.com/auth/calendar.events.readonly\` scope solely to display upcoming meetings and their conferencing links so you can schedule automated meeting recording. We do not modify or delete your calendar events.

## 2. How We Use & Protect Your Data

- **Service Delivery**: To transcribe audio, perform multi-speaker diarization, and generate structured meeting intelligence.
- **Encryption**: OAuth access and refresh tokens (including Google Calendar tokens) are encrypted at rest and transmitted exclusively over TLS.
- **No Unauthorized Data Sharing**: We do not sell your personal data, recordings, or Google user data to third parties, nor do we use Google Workspace API data to train generalized AI/ML models.

## 3. Data Retention & Deletion Rights

You may export or delete your recordings, revoke Google Calendar integration, or request full account deletion at any time from your account settings or by contacting support.

## 4. Contact Us

For privacy inquiries or data deletion requests, please contact us at **support@youten.bayuanugerah.my.id**.`,
  },
  terms_of_service: {
    id: 'fallback-terms-of-service',
    doc_type: 'terms_of_service',
    title: 'Terms of Service',
    version: '1.0.0',
    is_published: true,
    updated_at: FALLBACK_UPDATED_AT,
    content_markdown: `# Terms of Service

Effective Date: January 1, 2026

Welcome to Youten AI. By accessing or using our platform, you agree to be bound by these Terms of Service.

## 1. Use of Service

Youten AI provides AI-powered speech transcription, speaker diarization, and meeting synthesis tools. You agree to use the service only for lawful purposes and in compliance with applicable recording consent laws.

## 2. User Accounts & Responsibilities

- You are responsible for maintaining the confidentiality of your account credentials and workspace access.
- You retain ownership of all audio recordings, transcripts, and content you submit to Youten AI.
- You represent that you have obtained all necessary consents from meeting participants before recording or transcribing conversations.

## 3. Acceptable Use

You must not misuse the service, attempt unauthorized access to our systems, upload malicious content, or exceed rate and quota limits through automated abuse.

## 4. Service Availability & Modifications

We continuously improve Youten AI and may update features, quotas, or these terms from time to time. Material changes will be reflected by an updated version and effective date on this page.

## 5. Contact Us

If you have questions regarding these Terms of Service, please contact **support@youten.bayuanugerah.my.id**.`,
  },
};

interface BackendLegalResponse {
  status?: string;
  data?: Partial<LegalDocumentDTO>;
}

/**
 * Fetches a published public legal document from the Core API with ISR caching (60s).
 * Gracefully falls back to built-in Youten AI legal content if the upstream API is
 * unavailable during static builds or offline test runs.
 */
export async function fetchPublicLegalDocument(docType: LegalDocType): Promise<LegalDocumentDTO> {
  const fallback = FALLBACK_LEGAL_DOCUMENTS[docType];
  const apiBaseUrl = env.CORE_API_URL.trim().replace(/\/+$/, '');

  if (!apiBaseUrl) {
    return fallback;
  }

  try {
    const response = await fetch(`${apiBaseUrl}/v1/legal/${docType}`, {
      headers: { Accept: 'application/json' },
      next: { revalidate: 60 },
    });

    if (!response.ok) {
      return fallback;
    }

    const payload = (await response.json()) as BackendLegalResponse;
    const doc = payload?.data;

    if (!doc || typeof doc.title !== 'string' || typeof doc.content_markdown !== 'string') {
      return fallback;
    }

    return {
      id: typeof doc.id === 'string' && doc.id ? doc.id : fallback.id,
      doc_type: doc.doc_type === 'privacy_policy' || doc.doc_type === 'terms_of_service' ? doc.doc_type : docType,
      title: doc.title,
      content_markdown: doc.content_markdown,
      version: typeof doc.version === 'string' && doc.version ? doc.version : fallback.version,
      is_published: typeof doc.is_published === 'boolean' ? doc.is_published : true,
      updated_at: typeof doc.updated_at === 'string' && doc.updated_at ? doc.updated_at : fallback.updated_at,
    };
  } catch {
    return fallback;
  }
}
