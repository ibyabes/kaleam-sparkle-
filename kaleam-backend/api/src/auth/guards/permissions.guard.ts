import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

export const RequirePermission = (permission: string) =>
  SetMetadata('permission', permission);

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredPermission = this.reflector.get<string>(
      'permission',
      context.getHandler(),
    );

    if (!requiredPermission) {
      // No permission required, allow access
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('User not authenticated');
    }

    const userPermissions: string[] = user.permissions || [];

    // Admin role has all permissions
    if (user.role === 'admin') {
      return true;
    }

    // Check if user has the required permission
    if (!userPermissions.includes(requiredPermission)) {
      throw new ForbiddenException(
        `You do not have permission to ${requiredPermission}`,
      );
    }

    return true;
  }
}

