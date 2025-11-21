import { Injectable, BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';
import { StorageBucket } from './dto/upload-file.dto';
import type { Express } from 'express-serve-static-core';

@Injectable()
export class StorageService {
  private readonly uploadPath: string;

  constructor(private configService: ConfigService) {
    this.uploadPath = this.configService.get<string>('UPLOAD_PATH', './uploads');
    this.ensureDirectoryExists(this.uploadPath);
  }

  async uploadFile(
    file: Express.Multer.File,
    bucket: StorageBucket,
    organizationId: string,
    customPath?: string,
  ): Promise<string> {
    if (!file) {
      throw new BadRequestException('No file provided');
    }

    // Validate bucket
    if (!Object.values(StorageBucket).includes(bucket)) {
      throw new BadRequestException(`Invalid bucket: ${bucket}`);
    }

    // Ensure all organization directories exist before uploading
    this.ensureOrganizationDirectories(organizationId);

    // Create bucket directory with organization subfolder for multi-tenancy
    const bucketPath = path.join(this.uploadPath, bucket, organizationId);
    this.ensureDirectoryExists(bucketPath);

    // Generate filename if custom path not provided
    const filename = customPath || `${Date.now()}-${file.originalname}`;
    const filePath = path.join(bucketPath, filename);

    // Ensure filename is safe (no path traversal)
    if (filename.includes('..') || path.resolve(bucketPath, filename) !== filePath) {
      throw new BadRequestException('Invalid filename');
    }

    // Write file
    try {
      fs.writeFileSync(filePath, file.buffer);
    } catch (error) {
      throw new BadRequestException(`Failed to save file: ${error.message}`);
    }

    // Return relative path from uploads root
    return `${bucket}/${organizationId}/${filename}`;
  }

  getFileUrl(filePath: string): string {
    const apiUrl = this.configService.get<string>('API_URL', 'http://localhost:3000');
    return `${apiUrl}/storage/${filePath}`;
  }

  async deleteFile(filePath: string, organizationId: string): Promise<void> {
    // Validate path doesn't contain path traversal
    if (filePath.includes('..')) {
      throw new BadRequestException('Invalid file path');
    }

    // Extract organizationId from path (format: bucket/organizationId/filename)
    const pathParts = filePath.split('/');
    if (pathParts.length < 3 || pathParts[1] !== organizationId) {
      throw new ForbiddenException('File does not belong to your organization');
    }

    const fullPath = path.join(this.uploadPath, filePath);
    
    if (!fs.existsSync(fullPath)) {
      throw new NotFoundException('File not found');
    }

    try {
      fs.unlinkSync(fullPath);
    } catch (error) {
      throw new BadRequestException(`Failed to delete file: ${error.message}`);
    }
  }

  async getFile(filePath: string, organizationId: string): Promise<Buffer> {
    // Validate path doesn't contain path traversal
    if (filePath.includes('..')) {
      throw new BadRequestException('Invalid file path');
    }

    // Extract organizationId from path (format: bucket/organizationId/filename)
    const pathParts = filePath.split('/');
    if (pathParts.length < 3 || pathParts[1] !== organizationId) {
      throw new ForbiddenException('File does not belong to your organization');
    }

    const fullPath = path.join(this.uploadPath, filePath);
    
    if (!fs.existsSync(fullPath)) {
      throw new NotFoundException('File not found');
    }

    try {
      return fs.readFileSync(fullPath);
    } catch (error) {
      throw new BadRequestException(`Failed to read file: ${error.message}`);
    }
  }

  /**
   * Initialize all storage directories for an organization
   * Creates directories for all buckets (vehicle-photos, company-logos, expense-receipts, work-order-photos)
   */
  initializeOrganizationDirectories(organizationId: string): void {
    if (!organizationId) {
      throw new BadRequestException('Organization ID is required');
    }

    // Create directories for all buckets
    Object.values(StorageBucket).forEach((bucket) => {
      const bucketPath = path.join(this.uploadPath, bucket, organizationId);
      this.ensureDirectoryExists(bucketPath);
    });
  }

  /**
   * Ensure all storage directories exist for an organization
   * This is a safe method that can be called multiple times
   */
  ensureOrganizationDirectories(organizationId: string): void {
    if (!organizationId) {
      return; // Silently return if no organization ID
    }

    try {
      this.initializeOrganizationDirectories(organizationId);
    } catch (error) {
      // Log error but don't throw - this is a safety check
      console.warn(`Failed to ensure directories for organization ${organizationId}:`, error);
    }
  }

  private ensureDirectoryExists(dirPath: string): void {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
  }
}

