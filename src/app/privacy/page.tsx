import type { Metadata } from 'next';
import { LegalDocumentTemplate } from '@/components/templates/legal';
import { fetchPublicLegalDocument } from '@/server/services/legal.service';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description:
    'Learn how Youten AI collects, encrypts, processes, and protects your recordings, transcripts, and Google Calendar integration data.',
  alternates: {
    canonical: '/privacy',
  },
};

export default async function PrivacyPolicyPage() {
  const document = await fetchPublicLegalDocument('privacy_policy');
  return <LegalDocumentTemplate document={document} />;
}
