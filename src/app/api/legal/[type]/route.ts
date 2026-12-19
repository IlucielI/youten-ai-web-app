import { NextResponse } from 'next/server';
import { fetchPublicLegalDocument, resolveLegalDocType } from '@/server/services/legal.service';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ type: string }> }
) {
  const { type } = await params;
  const docType = resolveLegalDocType(type);

  if (!docType) {
    return NextResponse.json(
      {
        status: 'error',
        code: 'INVALID_LEGAL_DOC_TYPE',
        message: 'Invalid legal document type. Expected privacy_policy, privacy, terms_of_service, or terms.',
      },
      { status: 400 }
    );
  }

  const document = await fetchPublicLegalDocument(docType);
  return NextResponse.json({
    status: 'success',
    data: document,
  });
}
