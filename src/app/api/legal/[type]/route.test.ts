import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GET } from './route';
import * as legalService from '@/server/services/legal.service';
import type { LegalDocumentDTO } from '@/server/dtos/legal.dto';

describe('GET /api/legal/[type]', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('returns 200 with legal document for privacy_policy and alias privacy', async () => {
    const mockDoc: LegalDocumentDTO = {
      id: '1',
      doc_type: 'privacy_policy',
      title: 'Privacy Policy',
      content_markdown: '# Privacy Policy',
      version: '1.0.0',
      is_published: true,
      updated_at: '2026-01-01T00:00:00Z',
    };

    const spy = vi.spyOn(legalService, 'fetchPublicLegalDocument').mockResolvedValue(mockDoc);

    const resAlias = await GET(new Request('http://localhost:3000/api/legal/privacy'), {
      params: Promise.resolve({ type: 'privacy' }),
    });
    expect(resAlias.status).toBe(200);
    const jsonAlias = await resAlias.json();
    expect(jsonAlias.status).toBe('success');
    expect(jsonAlias.data).toEqual(mockDoc);
    expect(spy).toHaveBeenCalledWith('privacy_policy');

    const resCanonical = await GET(new Request('http://localhost:3000/api/legal/privacy_policy'), {
      params: Promise.resolve({ type: 'privacy_policy' }),
    });
    expect(resCanonical.status).toBe(200);
    expect(spy).toHaveBeenCalledWith('privacy_policy');
  });

  it('returns 200 with legal document for terms_of_service and alias terms', async () => {
    const mockDoc: LegalDocumentDTO = {
      id: '2',
      doc_type: 'terms_of_service',
      title: 'Terms of Service',
      content_markdown: '# Terms of Service',
      version: '1.0.0',
      is_published: true,
      updated_at: '2026-01-01T00:00:00Z',
    };

    const spy = vi.spyOn(legalService, 'fetchPublicLegalDocument').mockResolvedValue(mockDoc);

    const res = await GET(new Request('http://localhost:3000/api/legal/terms'), {
      params: Promise.resolve({ type: 'terms' }),
    });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.status).toBe('success');
    expect(json.data.doc_type).toBe('terms_of_service');
    expect(spy).toHaveBeenCalledWith('terms_of_service');
  });

  it('returns 400 for unsupported legal document type', async () => {
    const res = await GET(new Request('http://localhost:3000/api/legal/cookies'), {
      params: Promise.resolve({ type: 'cookies' }),
    });

    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.status).toBe('error');
    expect(json.code).toBe('INVALID_LEGAL_DOC_TYPE');
  });
});
