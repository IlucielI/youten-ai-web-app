'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { DocumentProcessingTemplate } from '@/components/templates/document-processing';

/**
 * Document Processing Stepper Route Page (< 20 lines).
 */
export default function DocumentProcessingPage() {
  const params = useParams();
  const documentId = Array.isArray(params?.id) ? params.id[0] : (params?.id as string) || '';

  return <DocumentProcessingTemplate documentId={documentId} />;
}
