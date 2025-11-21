import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User, UserRole } from '../auth/entities/user.entity';
import { UpdateUserDto } from './dto/update-user.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { PermissionsService } from '../auth/services/permissions.service';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private permissionsService: PermissionsService,
  ) {}

  async findAll(organizationId?: string): Promise<User[]> {
    const where: any = { isActive: true };

    if (organizationId) {
      where.organizationId = organizationId;
    }

    return this.userRepository.find({
      where,
      relations: ['organization'],
      select: ['id', 'fullName', 'email', 'roleEnum', 'roleId', 'organizationId', 'isActive', 'createdAt', 'updatedAt'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id },
      relations: ['organization'],
      select: ['id', 'fullName', 'email', 'role', 'organizationId', 'isActive', 'createdAt', 'updatedAt'],
    });

    if (!user) {
      throw new NotFoundException(`User with ID "${id}" not found`);
    }

    return user;
  }

  async update(id: string, updateUserDto: UpdateUserDto): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id },
      select: ['id', 'email', 'roleEnum', 'roleId'],
    });

    if (!user) {
      throw new NotFoundException(`User with ID "${id}" not found`);
    }

    // Check if email is being updated and if it conflicts
    if (updateUserDto.email && updateUserDto.email !== user.email) {
      const existingUser = await this.userRepository.findOne({
        where: { email: updateUserDto.email },
      });

      if (existingUser) {
        throw new ConflictException(
          `User with email "${updateUserDto.email}" already exists`,
        );
      }
    }

    // If role is being updated, update roleEnum and roleId
    if (updateUserDto.role !== undefined) {
      const roleEnum = updateUserDto.role as UserRole;
      const roleName = roleEnum === UserRole.ADMIN ? 'admin' :
                      roleEnum === UserRole.MANAGER ? 'manager' :
                      roleEnum === UserRole.TECHNICIAN ? 'technician' :
                      roleEnum === UserRole.CASHIER ? 'cashier' : null;

      if (roleName) {
        const role = await this.permissionsService.getRoleByName(roleName);
        if (role) {
          user.roleId = role.id;
          user.roleEnum = roleEnum;
        }
      }
    }

    // Update other fields
    if (updateUserDto.fullName !== undefined) {
      user.fullName = updateUserDto.fullName;
    }
    if (updateUserDto.email !== undefined) {
      user.email = updateUserDto.email.toLowerCase().trim();
    }
    if (updateUserDto.organizationId !== undefined) {
      user.organizationId = updateUserDto.organizationId;
    }
    if (updateUserDto.isActive !== undefined) {
      user.isActive = updateUserDto.isActive;
    }

    return this.userRepository.save(user);
  }

  async changePassword(id: string, changePasswordDto: ChangePasswordDto): Promise<void> {
    const user = await this.userRepository.findOne({
      where: { id },
      select: ['id', 'password'],
    });

    if (!user) {
      throw new NotFoundException(`User with ID "${id}" not found`);
    }

    // Verify current password
    const isPasswordValid = await bcrypt.compare(
      changePasswordDto.currentPassword,
      user.password,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    // Hash new password
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(changePasswordDto.newPassword, saltRounds);

    user.password = hashedPassword;
    await this.userRepository.save(user);
  }

  async softDelete(id: string): Promise<void> {
    const user = await this.findOne(id);
    user.isActive = false;
    await this.userRepository.save(user);
  }
}

