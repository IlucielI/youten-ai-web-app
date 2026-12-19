export type LegalDocType = 'privacy_policy' | 'terms_of_service';

export interface LegalDocumentDTO {
  id: string;
  doc_type: LegalDocType;
  title: string;
  content_markdown: string;
  version: string;
  is_published: boolean;
  updated_at: string;
}
