'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { DocumentDetailTemplate } from '@/components/templates/document-detail';

export default function DocumentDetailPage() {
  const params = useParams();
  const documentId = Array.isArray(params?.id) ? params.id[0] : (params?.id as string) || '';

  return <DocumentDetailTemplate documentId={documentId} />;
}
