import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Request,
  Res,
  ForbiddenException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { StorageService } from './storage.service';
import { StorageBucket } from './dto/upload-file.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';
import type { Response } from 'express';
import type { Express } from 'express-serve-static-core';

interface AuthenticatedRequest {
  user: JwtPayload;
  body?: any;
  query?: any;
  params?: any;
}

@Controller('storage')
@UseGuards(JwtAuthGuard)
export class StorageController {
  constructor(private readonly storageService: StorageService) {}

  private getOrganizationId(req: AuthenticatedRequest): string {
    const orgId = req.user.organizationId;
    if (!orgId) {
      throw new ForbiddenException('User must be associated with an organization');
    }
    return orgId;
  }

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(
    @UploadedFile() file: Express.Multer.File | undefined,
    @Request() req: AuthenticatedRequest,
  ) {
    if (!file) {
      throw new ForbiddenException('No file uploaded');
    }
    const organizationId = this.getOrganizationId(req);
    
    // Get bucket from query param or body
    const bucketParam = (req.body?.bucket || req.query?.bucket) as StorageBucket;
    if (!bucketParam || !Object.values(StorageBucket).includes(bucketParam)) {
      throw new ForbiddenException('Invalid or missing bucket. Valid buckets: vehicle-photos, company-logos, expense-receipts, work-order-photos');
    }

    const filePath = await this.storageService.uploadFile(
      file,
      bucketParam,
      organizationId,
    );

    const fileUrl = this.storageService.getFileUrl(filePath);

    return {
      path: filePath,
      url: fileUrl,
    };
  }

  @Get(':bucket/:organizationId/:filename')
  async getFile(
    @Param('bucket') bucket: string,
    @Param('organizationId') organizationId: string,
    @Param('filename') filename: string,
    @Request() req: AuthenticatedRequest,
    @Res() res: Response,
  ) {
    // Validate user has access to this organization's files
    const userOrgId = req.user.organizationId;
    if (!userOrgId || userOrgId !== organizationId) {
      throw new ForbiddenException('Access denied');
    }

    const filePath = `${bucket}/${organizationId}/${filename}`;
    const fileBuffer = await this.storageService.getFile(filePath, organizationId);

    // Determine content type based on file extension
    const ext = filename.split('.').pop()?.toLowerCase();
    const contentType = this.getContentType(ext || '');

    res.setHeader('Content-Type', contentType);
    res.send(fileBuffer);
  }

  @Get('path/*')
  async getFileByPath(
    @Param('0') filePath: string,
    @Request() req: AuthenticatedRequest,
    @Res() res: Response,
  ): Promise<void> {
    const organizationId = this.getOrganizationId(req);
    
    // Extract organizationId from path
    const pathParts = filePath.split('/');
    if (pathParts.length < 2 || pathParts[1] !== organizationId) {
      throw new ForbiddenException('Access denied');
    }

    const fileBuffer = await this.storageService.getFile(filePath, organizationId);
    const filename = pathParts[pathParts.length - 1];
    const ext = filename.split('.').pop()?.toLowerCase();
    const contentType = this.getContentType(ext || '');

    res.setHeader('Content-Type', contentType);
    res.send(fileBuffer);
  }

  @Delete('*')
  async deleteFile(@Param('0') filePath: string, @Request() req: AuthenticatedRequest) {
    const organizationId = this.getOrganizationId(req);
    await this.storageService.deleteFile(filePath, organizationId);
    return { message: 'File deleted successfully' };
  }

  private getContentType(ext: string): string {
    const contentTypes: Record<string, string> = {
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      gif: 'image/gif',
      webp: 'image/webp',
      pdf: 'application/pdf',
      txt: 'text/plain',
    };
    return contentTypes[ext] || 'application/octet-stream';
  }
}

