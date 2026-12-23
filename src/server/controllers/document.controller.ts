import { NextResponse } from 'next/server';
import { BaseController } from './base.controller';
import { IDocumentService } from '../services/document.service.interface';
import { documentService as defaultDocumentService } from '../services/document.service';
import { LinkExistingDocumentRequestSchema } from '../schemas/document.schema';
import { BadRequestError } from '../errors/app.error';
import { ILogger } from '../logger/logger.interface';

export class DocumentController extends BaseController {
  constructor(
    private readonly documentService: IDocumentService = defaultDocumentService,
    logger?: ILogger
  ) {
    super(logger);
  }

  private extractOwnershipToken(req: Request): string | undefined {
    const url = new URL(req.url);
    return (
      url.searchParams.get('ownership_token') ||
      url.searchParams.get('token') ||
      req.headers.get('x-ownership-token') ||
      undefined
    );
  }

  async upload(req: Request): Promise<NextResponse> {
    return this.handle(
      req,
      async () => {
        const formData = await req.formData();
        const file = formData.get('file');
        if (!file || !(file instanceof File)) {
          throw new BadRequestError('Document file is required');
        }
        return this.documentService.uploadDocument(formData);
      },
      { status: 201 }
    );
  }

  async getDownloadUrl(req: Request, id: string): Promise<NextResponse> {
    return this.handle(req, async () => {
      const ownershipToken = this.extractOwnershipToken(req);
      return this.documentService.getDownloadUrl(id, ownershipToken);
    });
  }

  async listAttachments(req: Request, recordingId: string): Promise<NextResponse> {
    return this.handle(req, async () => {
      const ownershipToken = this.extractOwnershipToken(req);
      return this.documentService.listRecordingAttachments(recordingId, ownershipToken);
    });
  }

  async attachNew(req: Request, recordingId: string): Promise<NextResponse> {
    return this.handle(
      req,
      async () => {
        const formData = await req.formData();
        const file = formData.get('file');
        if (!file || !(file instanceof File)) {
          throw new BadRequestError('Attachment file is required');
        }
        const formToken = formData.get('ownership_token');
        const ownershipToken =
          (typeof formToken === 'string' && formToken) ||
          this.extractOwnershipToken(req);
        return this.documentService.attachNewDocument(recordingId, formData, ownershipToken);
      },
      { status: 201 }
    );
  }

  async linkExisting(req: Request, recordingId: string): Promise<NextResponse> {
    return this.handle(
      req,
      async () => {
        const body = await this.getBody(req, LinkExistingDocumentRequestSchema);
        return this.documentService.linkExistingDocument(recordingId, body.document_id);
      },
      { status: 201 }
    );
  }

  async detach(req: Request, recordingId: string, docId: string): Promise<NextResponse> {
    return this.handle(req, async () => {
      const ownershipToken = this.extractOwnershipToken(req);
      return this.documentService.detachDocument(recordingId, docId, ownershipToken);
    });
  }
}

export const documentController = new DocumentController();
