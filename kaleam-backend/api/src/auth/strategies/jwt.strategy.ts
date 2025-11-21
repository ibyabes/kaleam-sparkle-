import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';

export interface JwtPayload {
  userId: string;
  email: string;
  role: string;
  organizationId: string | null;
  permissions?: string[];
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private configService: ConfigService,
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET', 'your-secret-key-change-in-production'),
    });
  }

  async validate(payload: JwtPayload) {
    const user = await this.userRepository.findOne({
      where: { id: payload.userId },
      relations: ['role', 'role.rolePermissions', 'role.rolePermissions.permission'],
      select: ['id', 'email', 'fullName', 'roleEnum', 'organizationId', 'roleId'],
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    // Get permissions from role or use from payload
    const permissions = user.role?.rolePermissions.map(
      (rp) => `${rp.permission.module}.${rp.permission.action}`,
    ) || payload.permissions || [];

    return {
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.roleEnum || payload.role,
      organizationId: user.organizationId,
      permissions,
    };
  }
}

