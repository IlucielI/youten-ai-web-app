import type { Metadata } from 'next';
import { LegalDocumentTemplate } from '@/components/templates/legal';
import { fetchPublicLegalDocument } from '@/server/services/legal.service';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Terms of Service',
  description:
    'Read the Terms of Service governing your use of Youten AI speech transcription, speaker diarization, and meeting intelligence services.',
  alternates: {
    canonical: '/terms',
  },
};

export default async function TermsOfServicePage() {
  const document = await fetchPublicLegalDocument('terms_of_service');
  return <LegalDocumentTemplate document={document} />;
}
