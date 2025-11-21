import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { User, UserRole } from './entities/user.entity';
import { Role } from './entities/role.entity';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtPayload } from './strategies/jwt.strategy';
import { PermissionsService } from './services/permissions.service';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private jwtService: JwtService,
    private permissionsService: PermissionsService,
  ) {}

  async register(registerDto: RegisterDto) {
    const { email, password, fullName, role, organizationId } = registerDto;

    // Normalize email to lowercase
    const normalizedEmail = email.toLowerCase().trim();

    // Check if user already exists (case-insensitive)
    const existingUser = await this.userRepository.findOne({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    // Hash password
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Determine role assignment
    let assignedRole: Role | null = null;
    let roleEnum: UserRole | null = null;

    if (organizationId) {
      // Check if this is the first user in the organization
      const orgUserCount = await this.userRepository.count({
        where: { organizationId },
      });

      if (orgUserCount === 0) {
        // First user becomes admin (ignore requested role)
        assignedRole = await this.permissionsService.getRoleByName('admin');
        roleEnum = UserRole.ADMIN;
      } else {
        // For subsequent users, use the requested role or default to manager
        if (role) {
          const requestedRoleName = role === UserRole.ADMIN ? 'admin' :
                                   role === UserRole.MANAGER ? 'manager' :
                                   role === UserRole.TECHNICIAN ? 'technician' :
                                   role === UserRole.CASHIER ? 'cashier' : 'manager';
          assignedRole = await this.permissionsService.getRoleByName(requestedRoleName);
          roleEnum = role;
        } else {
          // No role specified, default to manager
          assignedRole = await this.permissionsService.getRoleByName('manager');
          roleEnum = UserRole.MANAGER;
        }
      }
    } else {
      // No organization - assign based on requested role or default to cashier
      const requestedRoleName = role === UserRole.ADMIN ? 'admin' :
                                role === UserRole.MANAGER ? 'manager' :
                                role === UserRole.TECHNICIAN ? 'technician' : 'cashier';
      assignedRole = await this.permissionsService.getRoleByName(requestedRoleName);
      roleEnum = role || UserRole.CASHIER;
    }

    // Create new user
    const user = this.userRepository.create({
      email: normalizedEmail,
      password: hashedPassword,
      fullName,
      roleId: assignedRole?.id || null,
      roleEnum: roleEnum,
      organizationId: organizationId || undefined,
    });

    const savedUser = await this.userRepository.save(user);

    // Load user with role and permissions
    const userWithRole = await this.userRepository.findOne({
      where: { id: savedUser.id },
      relations: ['role', 'role.rolePermissions', 'role.rolePermissions.permission'],
    });

    // Get permissions
    const permissions = userWithRole?.role?.rolePermissions.map(
      (rp) => `${rp.permission.module}.${rp.permission.action}`,
    ) || [];

    // Generate JWT token (auto-login after registration)
    const payload: JwtPayload = {
      userId: savedUser.id,
      email: savedUser.email,
      role: roleEnum || 'cashier',
      organizationId: savedUser.organizationId || null,
      permissions,
    };

    const accessToken = this.jwtService.sign(payload);

    // Return token and user info (same format as login)
    return {
      accessToken,
      user: {
        id: savedUser.id,
        email: savedUser.email,
        fullName: savedUser.fullName,
        role: roleEnum || 'cashier',
        roleId: assignedRole?.id || null,
        organizationId: savedUser.organizationId,
      },
      permissions,
    };
  }

  async login(loginDto: LoginDto) {
    const { email, password } = loginDto;

    // Normalize email to lowercase
    const normalizedEmail = email.toLowerCase().trim();

    // Find user with password field (case-insensitive)
    const user = await this.userRepository.findOne({
      where: { email: normalizedEmail },
      select: ['id', 'email', 'password', 'roleEnum', 'organizationId', 'fullName', 'roleId'],
      relations: ['role', 'role.rolePermissions', 'role.rolePermissions.permission'],
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Compare password
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Get permissions from role
    const permissions = user.role?.rolePermissions.map(
      (rp) => `${rp.permission.module}.${rp.permission.action}`,
    ) || [];

    // Generate JWT token
    const payload: JwtPayload = {
      userId: user.id,
      email: user.email,
      role: user.roleEnum || 'cashier',
      organizationId: user.organizationId || null,
      permissions,
    };

    const accessToken = this.jwtService.sign(payload);

    // Return token and user info
    return {
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.roleEnum || 'cashier',
        roleId: user.roleId,
        organizationId: user.organizationId,
      },
      permissions,
    };
  }

  async validateUser(userId: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { id: userId },
      relations: ['role', 'role.rolePermissions', 'role.rolePermissions.permission'],
      select: ['id', 'email', 'fullName', 'roleEnum', 'organizationId', 'roleId'],
    });
  }

  async getCurrentUser(userId: string) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: ['organization', 'role'],
      select: ['id', 'email', 'fullName', 'roleEnum', 'organizationId', 'roleId', 'isActive', 'createdAt', 'updatedAt'],
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.roleEnum || 'cashier',
      roleId: user.roleId,
      organizationId: user.organizationId,
      isActive: user.isActive,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}

