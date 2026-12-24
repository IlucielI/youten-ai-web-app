import { NextResponse } from 'next/server';
import { BaseController } from './base.controller';
import { IDocumentService } from '../services/document.service.interface';
import { documentService as defaultDocumentService } from '../services/document.service';
import { LinkExistingDocumentRequestSchema } from '../schemas/document.schema';
import {
  RecordingFilterQuerySchema,
  ShareToggleRequestSchema,
} from '../schemas/recording.schema';
import {
  RegenerateSummaryRequestSchema,
  UpdateSummaryVersionRequestSchema,
} from '../schemas/summary.schema';
import { MoveRecordingFolderSchema } from '../schemas/workspace.schema';
import { OWNERSHIP_TOKEN_HEADER } from '../constants';
import { BadRequestError } from '../errors/app.error';
import { ILogger } from '../logger/logger.interface';

const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

export class DocumentController extends BaseController {
  constructor(
    private readonly documentService: IDocumentService = defaultDocumentService,
    logger?: ILogger
  ) {
    super(logger);
  }

  private assertSafeId(id: string): void {
    if (!SAFE_ID_REGEX.test(id)) {
      throw new BadRequestError('Invalid resource ID');
    }
  }

  private extractOwnershipToken(req: Request): string | undefined {
    const url = new URL(req.url);
    return (
      url.searchParams.get('ownership_token') ||
      url.searchParams.get('token') ||
      req.headers.get(OWNERSHIP_TOKEN_HEADER) ||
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

  async list(req: Request): Promise<NextResponse> {
    return this.handle(req, async () => {
      const query = this.getQuery(req, RecordingFilterQuerySchema);
      return this.documentService.listDocuments(query);
    });
  }

  async getDetail(req: Request, id: string): Promise<NextResponse> {
    return this.handle(req, async () => {
      this.assertSafeId(id);
      const ownershipToken = this.extractOwnershipToken(req);
      return this.documentService.getDocumentDetail(id, ownershipToken);
    });
  }

  async delete(req: Request, id: string): Promise<NextResponse> {
    return this.handle(req, async () => {
      this.assertSafeId(id);
      const ownershipToken = this.extractOwnershipToken(req);
      return this.documentService.deleteDocument(id, ownershipToken);
    });
  }

  async retry(req: Request, id: string): Promise<NextResponse> {
    return this.handle(req, async () => {
      this.assertSafeId(id);
      const ownershipToken = this.extractOwnershipToken(req);
      return this.documentService.retryDocument(id, ownershipToken);
    });
  }

  async moveFolder(req: Request, id: string): Promise<NextResponse> {
    return this.handle(req, async () => {
      this.assertSafeId(id);
      const body = await this.getBody(req, MoveRecordingFolderSchema);
      return this.documentService.moveDocumentFolder(
        id,
        body.folder_id ?? null,
        body.workspace_id ?? null
      );
    });
  }

  async toggleShare(req: Request, id: string): Promise<NextResponse> {
    return this.handle(req, async () => {
      this.assertSafeId(id);
      const ownershipToken = this.extractOwnershipToken(req);
      const body = await this.getBody(req, ShareToggleRequestSchema);
      return this.documentService.toggleShare(id, body, ownershipToken);
    });
  }

  async regenerateSummary(req: Request, id: string): Promise<NextResponse> {
    return this.handle(req, async () => {
      this.assertSafeId(id);
      const ownershipToken = this.extractOwnershipToken(req);
      const body = await this.getBody(req, RegenerateSummaryRequestSchema);
      return this.documentService.regenerateSummary(id, body, ownershipToken);
    });
  }

  async listSummaries(req: Request, id: string): Promise<NextResponse> {
    return this.handle(req, async () => {
      this.assertSafeId(id);
      const ownershipToken = this.extractOwnershipToken(req);
      return this.documentService.listSummaryVersions(id, ownershipToken);
    });
  }

  async activateSummary(req: Request, id: string, versionId: string): Promise<NextResponse> {
    return this.handle(req, async () => {
      this.assertSafeId(id);
      this.assertSafeId(versionId);
      const ownershipToken = this.extractOwnershipToken(req);
      return this.documentService.activateSummaryVersion(id, versionId, ownershipToken);
    });
  }

  async updateSummary(req: Request, id: string, versionId: string): Promise<NextResponse> {
    return this.handle(req, async () => {
      this.assertSafeId(id);
      this.assertSafeId(versionId);
      const body = await this.getBody(req, UpdateSummaryVersionRequestSchema);
      const ownershipToken = this.extractOwnershipToken(req) || body.ownership_token || undefined;
      return this.documentService.updateSummaryVersion(
        id,
        versionId,
        {
          ...body,
          ownership_token: ownershipToken,
        },
        ownershipToken
      );
    });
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
