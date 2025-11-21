import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  HttpCode,
  HttpStatus,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Request,
  ForbiddenException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { OrganizationsService } from './organizations.service';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';
import { StorageService } from '../storage/storage.service';
import { StorageBucket } from '../storage/dto/upload-file.dto';

interface AuthenticatedRequest {
  user: JwtPayload;
  body?: any;
  query?: any;
  params?: any;
}

@Controller('organizations')
@UseGuards(JwtAuthGuard)
export class OrganizationsController {
  constructor(
    private readonly organizationsService: OrganizationsService,
    private readonly storageService: StorageService,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() createOrganizationDto: CreateOrganizationDto) {
    return this.organizationsService.create(createOrganizationDto);
  }

  @Get()
  findAll() {
    return this.organizationsService.findAll();
  }

  @Get('me')
  async getMyOrganization(@Request() req: AuthenticatedRequest) {
    const organizationId = req.user.organizationId;
    if (!organizationId) {
      throw new ForbiddenException('User is not associated with an organization');
    }
    return this.organizationsService.findOne(organizationId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.organizationsService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateOrganizationDto: UpdateOrganizationDto,
    @Request() req: AuthenticatedRequest,
  ) {
    // Ensure user can only update their own organization
    const organizationId = req.user.organizationId;
    if (organizationId && id !== organizationId) {
      throw new ForbiddenException('You can only update your own organization');
    }
    return this.organizationsService.update(id, updateOrganizationDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string) {
    return this.organizationsService.remove(id);
  }

  @Post(':id/initialize-storage')
  async initializeStorage(@Param('id') id: string) {
    // Ensure organization exists
    await this.organizationsService.findOne(id);
    
    // Initialize storage directories
    this.storageService.initializeOrganizationDirectories(id);
    
    return {
      message: 'Storage directories initialized successfully',
      organizationId: id,
    };
  }

  @Post(':id/logo')
  @UseInterceptors(FileInterceptor('file'))
  async uploadLogo(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Request() req: AuthenticatedRequest,
  ) {
    if (!file) {
      throw new ForbiddenException('No file uploaded');
    }
    // Ensure user can only update their own organization
    const organizationId = req.user.organizationId;
    if (organizationId && id !== organizationId) {
      throw new ForbiddenException('You can only update your own organization');
    }

    if (!file) {
      throw new ForbiddenException('No file provided');
    }

    // Upload file to storage
    const filePath = await this.storageService.uploadFile(
      file,
      StorageBucket.COMPANY_LOGOS,
      id,
    );

    // Get file URL
    const logoUrl = this.storageService.getFileUrl(filePath);

    // Update organization with logo URL
    const organization = await this.organizationsService.update(id, { logoUrl });

    return {
      ...organization,
      logoUrl,
    };
  }

  // Loyalty Settings
  @Get('me/loyalty-settings')
  async getLoyaltySettings(@Request() req: AuthenticatedRequest) {
    const organizationId = req.user.organizationId;
    if (!organizationId) {
      throw new ForbiddenException('User must be associated with an organization');
    }
    return this.organizationsService.getLoyaltySettings(organizationId);
  }

  @Patch('me/loyalty-settings')
  async updateLoyaltySettings(
    @Request() req: AuthenticatedRequest,
    @Body() body: { moduleEnabled: boolean; allowMultipleCards?: boolean },
  ) {
    const organizationId = req.user.organizationId;
    if (!organizationId) {
      throw new ForbiddenException('User must be associated with an organization');
    }
    return this.organizationsService.updateLoyaltySettings(
      organizationId,
      body.moduleEnabled,
      body.allowMultipleCards,
    );
  }
}

