import { Injectable, ForbiddenException } from '@nestjs/common';
import { WorkspaceRole, WorkspacePermission } from '@prisma/client';
import { PrismaRepository } from '../../database/prisma/prisma.service';
import {
  IWorkspacePermissionService,
  DEFAULT_ROLE_PERMISSIONS,
  WORKSPACE_ERRORS,
} from '../../dtos/workspace';

@Injectable()
export class WorkspacePermissionService implements IWorkspacePermissionService {
  constructor(private readonly prisma: PrismaRepository<'workspaceMember'>) {}

  async hasPermission(
    userId: string,
    workspaceId: string,
    permission: WorkspacePermission
  ): Promise<boolean> {
    const member = await this.getWorkspaceMember(userId, workspaceId);
    if (!member) return false;

    // Owner has all permissions
    if (member.role === WorkspaceRole.OWNER) return true;

    // Check specific permissions
    const userPermissions = this.parsePermissions(member.permissions);
    if (userPermissions.includes(permission)) return true;

    // Check role-based permissions
    const rolePermissions = DEFAULT_ROLE_PERMISSIONS[member.role];
    return rolePermissions.includes(permission);
  }

  async hasAnyPermission(
    userId: string,
    workspaceId: string,
    permissions: WorkspacePermission[]
  ): Promise<boolean> {
    for (const permission of permissions) {
      if (await this.hasPermission(userId, workspaceId, permission)) {
        return true;
      }
    }
    return false;
  }

  async getUserWorkspaceRole(
    userId: string,
    workspaceId: string
  ): Promise<WorkspaceRole | null> {
    const member = await this.getWorkspaceMember(userId, workspaceId);
    return member?.role || null;
  }

  async getUserWorkspacePermissions(
    userId: string,
    workspaceId: string
  ): Promise<WorkspacePermission[]> {
    const member = await this.getWorkspaceMember(userId, workspaceId);
    if (!member) return [];

    if (member.role === WorkspaceRole.OWNER) {
      return Object.values(WorkspacePermission);
    }

    const specificPermissions = this.parsePermissions(member.permissions);
    const rolePermissions = DEFAULT_ROLE_PERMISSIONS[member.role];

    // Combine and deduplicate permissions
    const allPermissions = [
      ...new Set([...specificPermissions, ...rolePermissions]),
    ];
    return allPermissions;
  }

  async isWorkspaceOwner(
    userId: string,
    workspaceId: string
  ): Promise<boolean> {
    const role = await this.getUserWorkspaceRole(userId, workspaceId);
    return role === WorkspaceRole.OWNER;
  }

  async isWorkspaceMember(
    userId: string,
    workspaceId: string
  ): Promise<boolean> {
    const member = await this.getWorkspaceMember(userId, workspaceId);
    return !!member && !member.deletedAt;
  }

  async requirePermission(
    userId: string,
    workspaceId: string,
    permission: WorkspacePermission
  ): Promise<void> {
    const hasPermission = await this.hasPermission(
      userId,
      workspaceId,
      permission
    );
    if (!hasPermission) {
      throw new ForbiddenException(WORKSPACE_ERRORS.INSUFFICIENT_PERMISSIONS);
    }
  }

  async requireAnyPermission(
    userId: string,
    workspaceId: string,
    permissions: WorkspacePermission[]
  ): Promise<void> {
    const hasPermission = await this.hasAnyPermission(
      userId,
      workspaceId,
      permissions
    );
    if (!hasPermission) {
      throw new ForbiddenException(WORKSPACE_ERRORS.INSUFFICIENT_PERMISSIONS);
    }
  }

  async requireOwnership(userId: string, workspaceId: string): Promise<void> {
    const isOwner = await this.isWorkspaceOwner(userId, workspaceId);
    if (!isOwner) {
      throw new ForbiddenException(WORKSPACE_ERRORS.INSUFFICIENT_PERMISSIONS);
    }
  }

  async requireMembership(userId: string, workspaceId: string): Promise<void> {
    const isMember = await this.isWorkspaceMember(userId, workspaceId);
    if (!isMember) {
      throw new ForbiddenException(WORKSPACE_ERRORS.INSUFFICIENT_PERMISSIONS);
    }
  }

  private async getWorkspaceMember(userId: string, workspaceId: string) {
    return await this.prisma.model.workspaceMember.findFirst({
      where: {
        userId,
        workspaceId,
        deletedAt: null,
      },
    });
  }

  private parsePermissions(permissionsJson: string): WorkspacePermission[] {
    try {
      const permissions = JSON.parse(permissionsJson);
      return Array.isArray(permissions) ? permissions : [];
    } catch {
      return [];
    }
  }

  static serializePermissions(permissions: WorkspacePermission[]): string {
    return JSON.stringify(permissions || []);
  }

  static getDefaultPermissionsForRole(
    role: WorkspaceRole
  ): WorkspacePermission[] {
    return DEFAULT_ROLE_PERMISSIONS[role] || [];
  }
}
