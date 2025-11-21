import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  Delete,
  Query,
  UseGuards,
  Request,
  ForbiddenException,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UserRole } from '../auth/entities/user.entity';

interface AuthenticatedRequest extends Request {
  user: {
    userId: string;
    email: string;
    role: string;
    organizationId: string | null;
  };
}

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  private isAdminOrManager(role: string): boolean {
    return role === UserRole.ADMIN || role === UserRole.MANAGER;
  }

  @Get()
  async findAll(
    @Request() req: AuthenticatedRequest,
    @Query('organizationId') organizationId?: string,
  ) {
    const user = req.user;
    
    // Only admin/manager can list all users
    if (!this.isAdminOrManager(user.role)) {
      throw new ForbiddenException('Only admins and managers can list users');
    }

    return this.usersService.findAll(organizationId);
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const user = req.user;

    // Users can only view their own profile unless they're admin/manager
    if (id !== user.userId && !this.isAdminOrManager(user.role)) {
      throw new ForbiddenException('You can only view your own profile');
    }

    return this.usersService.findOne(id);
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() updateUserDto: UpdateUserDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const user = req.user;

    // Only admin/manager can update other users
    if (id !== user.userId && !this.isAdminOrManager(user.role)) {
      throw new ForbiddenException('You can only update your own profile');
    }

    // Regular users cannot change their own role or isActive status
    if (id === user.userId && !this.isAdminOrManager(user.role)) {
      if (updateUserDto.role !== undefined) {
        throw new ForbiddenException('You cannot change your own role');
      }
      if (updateUserDto.isActive !== undefined) {
        throw new ForbiddenException('You cannot change your own active status');
      }
    }

    return this.usersService.update(id, updateUserDto);
  }

  @Patch(':id/change-password')
  async changePassword(
    @Param('id') id: string,
    @Body() changePasswordDto: ChangePasswordDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const user = req.user;

    // Users can only change their own password
    if (id !== user.userId) {
      throw new ForbiddenException('You can only change your own password');
    }

    await this.usersService.changePassword(id, changePasswordDto);
    return { message: 'Password changed successfully' };
  }

  @Delete(':id')
  async remove(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    const user = req.user;

    // Only admin/manager can soft delete users
    if (!this.isAdminOrManager(user.role)) {
      throw new ForbiddenException('Only admins and managers can delete users');
    }

    // Prevent self-deletion
    if (id === user.userId) {
      throw new ForbiddenException('You cannot delete your own account');
    }

    await this.usersService.softDelete(id);
    return { message: 'User deactivated successfully' };
  }
}

