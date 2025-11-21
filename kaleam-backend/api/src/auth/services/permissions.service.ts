import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { Role } from '../entities/role.entity';
import { Permission } from '../entities/permission.entity';
import { RolePermission } from '../entities/role-permission.entity';

@Injectable()
export class PermissionsService {
  constructor(
    @InjectRepository(Role)
    private roleRepository: Repository<Role>,
    @InjectRepository(Permission)
    private permissionRepository: Repository<Permission>,
    @InjectRepository(RolePermission)
    private rolePermissionRepository: Repository<RolePermission>,
  ) {}

  async seedRoles(): Promise<void> {
    const defaultRoles = [
      { name: 'admin', description: 'Full system access', isDefault: true },
      { name: 'manager', description: 'Management access with limited delete permissions', isDefault: true },
      { name: 'cashier', description: 'Cashier access for transactions', isDefault: true },
      { name: 'technician', description: 'Technician access for work orders', isDefault: true },
    ];

    for (const roleData of defaultRoles) {
      const existingRole = await this.roleRepository.findOne({
        where: { name: roleData.name, organizationId: IsNull() },
      });

      if (!existingRole) {
        const role = this.roleRepository.create({
          ...roleData,
          organizationId: null, // Global roles
        });
        await this.roleRepository.save(role);
      }
    }
  }

  async seedPermissions(): Promise<Permission[]> {
    const modules = [
      'organization',
      'users',
      'customers',
      'vehicles',
      'services',
      'service_groups',
      'work_orders',
      'invoices',
      'payments',
      'expenses',
      'loyalty',
      'accounts',
      'journal',
      'ledger',
    ];

    const actions = ['read', 'create', 'update', 'delete'];

    const permissions: Permission[] = [];

    for (const module of modules) {
      for (const action of actions) {
        const existing = await this.permissionRepository.findOne({
          where: { module, action },
        });

        if (!existing) {
          const permission = this.permissionRepository.create({
            module,
            action,
            description: `${action} access for ${module}`,
          });
          const saved = await this.permissionRepository.save(permission);
          permissions.push(saved);
        } else {
          permissions.push(existing);
        }
      }
    }

    return permissions;
  }

  async assignPermissionsToRoles(): Promise<void> {
    const adminRole = await this.roleRepository.findOne({
      where: { name: 'admin', organizationId: IsNull() },
    });
    const managerRole = await this.roleRepository.findOne({
      where: { name: 'manager', organizationId: IsNull() },
    });
    const cashierRole = await this.roleRepository.findOne({
      where: { name: 'cashier', organizationId: IsNull() },
    });
    const technicianRole = await this.roleRepository.findOne({
      where: { name: 'technician', organizationId: IsNull() },
    });

    if (!adminRole || !managerRole || !cashierRole || !technicianRole) {
      throw new Error('Roles not found. Please seed roles first.');
    }

    const allPermissions = await this.permissionRepository.find();

    // Admin: All permissions
    for (const permission of allPermissions) {
      const existing = await this.rolePermissionRepository.findOne({
        where: { roleId: adminRole.id, permissionId: permission.id },
      });
      if (!existing) {
        await this.rolePermissionRepository.save({
          roleId: adminRole.id,
          permissionId: permission.id,
        });
      }
    }

    // Manager: read/create/update for all, no delete on accounting
    const accountingModules = ['accounts', 'journal', 'ledger'];
    for (const permission of allPermissions) {
      if (permission.action === 'delete' && accountingModules.includes(permission.module)) {
        continue; // Skip delete on accounting for manager
      }
      if (permission.action !== 'delete' || !accountingModules.includes(permission.module)) {
        const existing = await this.rolePermissionRepository.findOne({
          where: { roleId: managerRole.id, permissionId: permission.id },
        });
        if (!existing) {
          await this.rolePermissionRepository.save({
            roleId: managerRole.id,
            permissionId: permission.id,
          });
        }
      }
    }

    // Cashier: read customers/services/workorders, create payments/invoices, read-only accounting
    const cashierReadModules = ['customers', 'services', 'service_groups', 'work_orders', 'accounts', 'journal', 'ledger'];
    const cashierCreateModules = ['payments', 'invoices'];
    
    for (const permission of allPermissions) {
      if (permission.action === 'read' && cashierReadModules.includes(permission.module)) {
        const existing = await this.rolePermissionRepository.findOne({
          where: { roleId: cashierRole.id, permissionId: permission.id },
        });
        if (!existing) {
          await this.rolePermissionRepository.save({
            roleId: cashierRole.id,
            permissionId: permission.id,
          });
        }
      } else if (permission.action === 'create' && cashierCreateModules.includes(permission.module)) {
        const existing = await this.rolePermissionRepository.findOne({
          where: { roleId: cashierRole.id, permissionId: permission.id },
        });
        if (!existing) {
          await this.rolePermissionRepository.save({
            roleId: cashierRole.id,
            permissionId: permission.id,
          });
        }
      }
    }

    // Technician: read their work orders only (we'll handle filtering in service)
    const workOrderRead = allPermissions.find(
      (p) => p.module === 'work_orders' && p.action === 'read',
    );
    if (workOrderRead) {
      const existing = await this.rolePermissionRepository.findOne({
        where: { roleId: technicianRole.id, permissionId: workOrderRead.id },
      });
      if (!existing) {
        await this.rolePermissionRepository.save({
          roleId: technicianRole.id,
          permissionId: workOrderRead.id,
        });
      }
    }
  }

  async getUserPermissions(userId: string): Promise<string[]> {
    const userRepo = this.roleRepository.manager.getRepository('users');
    const user = await userRepo.findOne({
      where: { id: userId },
      relations: ['role', 'role.rolePermissions', 'role.rolePermissions.permission'],
    });

    if (!user || !(user as any).role) {
      return [];
    }

    const role = (user as any).role;
    const permissions = role.rolePermissions.map(
      (rp: any) => `${rp.permission.module}.${rp.permission.action}`,
    );

    return permissions;
  }

  async seedAll(): Promise<void> {
    await this.seedRoles();
    await this.seedPermissions();
    await this.assignPermissionsToRoles();
  }

  async getRoleByName(name: string, organizationId?: string | null): Promise<Role | null> {
    const where: any = { name };
    if (organizationId === null || organizationId === undefined) {
      where.organizationId = IsNull();
    } else {
      where.organizationId = organizationId;
    }
    return this.roleRepository.findOne({ where });
  }
}

