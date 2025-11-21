import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SuperAdminUser } from '../entities/super-admin-user.entity';

export interface SuperAdminJwtPayload {
  adminId: string;
  email: string;
}

@Injectable()
export class SuperAdminJwtStrategy extends PassportStrategy(Strategy, 'super-admin-jwt') {
  constructor(
    private configService: ConfigService,
    @InjectRepository(SuperAdminUser)
    private superAdminRepository: Repository<SuperAdminUser>,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET', 'your-secret-key-change-in-production'),
    });
  }

  async validate(payload: SuperAdminJwtPayload) {
    const admin = await this.superAdminRepository.findOne({
      where: { id: payload.adminId },
    });

    if (!admin || !admin.isActive) {
      throw new UnauthorizedException('Super admin not found or inactive');
    }

    return {
      adminId: admin.id,
      email: admin.email,
    };
  }
}

