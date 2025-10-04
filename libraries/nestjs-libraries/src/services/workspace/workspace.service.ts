import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { WorkspaceRole, WorkspacePermission } from '@prisma/client';
import { PrismaRepository } from '../../database/prisma/prisma.service';
import { WorkspacePermissionService } from './workspace-permission.service';
import {
  IWorkspaceService,
  CreateWorkspaceData,
  UpdateWorkspaceData,
  WorkspaceWithCounts,
  WORKSPACE_ERRORS,
} from '../../dtos/workspace';

@Injectable()
export class WorkspaceService implements IWorkspaceService {
  constructor(
    private readonly prisma: PrismaRepository<
      'workspace' | 'workspaceMember' | 'workspaceIntegration' | 'organization'
    >,
    private readonly permissionService: WorkspacePermissionService
  ) {}

  async createWorkspace(
    data: CreateWorkspaceData
  ): Promise<WorkspaceWithCounts> {
    // Verify user has access to organization
    await this.verifyOrganizationAccess(
      data.creatorUserId,
      data.organizationId
    );

    // Create workspace
    const workspace = await this.prisma.model.workspace.create({
      data: {
        name: data.name,
        description: data.description,
        isDefault: data.isDefault || false,
        organizationId: data.organizationId,
      },
    });

    // Add creator as owner
    await this.prisma.model.workspaceMember.create({
      data: {
        userId: data.creatorUserId,
        workspaceId: workspace.id,
        role: WorkspaceRole.OWNER,
        permissions: WorkspacePermissionService.serializePermissions(
          WorkspacePermissionService.getDefaultPermissionsForRole(
            WorkspaceRole.OWNER
          )
        ),
        joinedAt: new Date(),
      },
    });

    return this.enrichWorkspaceWithCounts(workspace, data.creatorUserId);
  }

  async getWorkspaceById(
    id: string,
    userId?: string
  ): Promise<WorkspaceWithCounts | null> {
    const workspace = await this.prisma.model.workspace.findFirst({
      where: {
        id,
        deletedAt: null,
      },
    });

    if (!workspace) return null;

    // If userId provided, check if user has access
    if (userId) {
      const isMember = await this.permissionService.isWorkspaceMember(
        userId,
        id
      );
      if (!isMember) return null;
    }

    return this.enrichWorkspaceWithCounts(workspace, userId);
  }

  async getUserWorkspaces(
    userId: string,
    organizationId?: string
  ): Promise<WorkspaceWithCounts[]> {
    const whereClause: any = {
      members: {
        some: {
          userId,
          deletedAt: null,
        },
      },
      deletedAt: null,
    };

    if (organizationId) {
      whereClause.organizationId = organizationId;
    }

    const workspaces = await this.prisma.model.workspace.findMany({
      where: whereClause,
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });

    return Promise.all(
      workspaces.map((workspace) =>
        this.enrichWorkspaceWithCounts(workspace, userId)
      )
    );
  }

  async updateWorkspace(
    id: string,
    data: UpdateWorkspaceData,
    userId: string
  ): Promise<WorkspaceWithCounts> {
    // Check if workspace exists and user has permission
    const workspace = await this.getWorkspaceById(id);
    if (!workspace) {
      throw new NotFoundException(WORKSPACE_ERRORS.WORKSPACE_NOT_FOUND);
    }

    await this.permissionService.requirePermission(
      userId,
      id,
      WorkspacePermission.WORKSPACE_SETTINGS
    );

    const updatedWorkspace = await this.prisma.model.workspace.update({
      where: { id },
      data: {
        name: data.name,
        description: data.description,
      },
    });

    return this.enrichWorkspaceWithCounts(updatedWorkspace, userId);
  }

  async deleteWorkspace(id: string, userId: string): Promise<void> {
    const workspace = await this.getWorkspaceById(id);
    if (!workspace) {
      throw new NotFoundException(WORKSPACE_ERRORS.WORKSPACE_NOT_FOUND);
    }

    if (workspace.isDefault) {
      throw new BadRequestException(
        WORKSPACE_ERRORS.CANNOT_DELETE_DEFAULT_WORKSPACE
      );
    }

    await this.permissionService.requireOwnership(userId, id);

    // Soft delete the workspace
    await this.prisma.model.workspace.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    // Soft delete all members
    await this.prisma.model.workspaceMember.updateMany({
      where: { workspaceId: id },
      data: { deletedAt: new Date() },
    });
  }

  async getDefaultWorkspace(
    organizationId: string
  ): Promise<WorkspaceWithCounts | null> {
    const workspace = await this.prisma.model.workspace.findFirst({
      where: {
        organizationId,
        isDefault: true,
        deletedAt: null,
      },
    });

    if (!workspace) return null;

    return this.enrichWorkspaceWithCounts(workspace);
  }

  async createDefaultWorkspace(
    organizationId: string,
    creatorUserId: string
  ): Promise<WorkspaceWithCounts> {
    // Get organization name for default workspace name
    const organization = await this.prisma.model.organization.findUnique({
      where: { id: organizationId },
    });

    const workspaceName = organization
      ? `${organization.name} Workspace`
      : 'Default Workspace';

    return this.createWorkspace({
      name: workspaceName,
      description: 'Default workspace for your organization',
      organizationId,
      creatorUserId,
      isDefault: true,
    });
  }

  private async enrichWorkspaceWithCounts(
    workspace: any,
    userId?: string
  ): Promise<WorkspaceWithCounts> {
    // Get member count
    const memberCount = await this.prisma.model.workspaceMember.count({
      where: {
        workspaceId: workspace.id,
        deletedAt: null,
      },
    });

    // Get integration count
    const integrationCount = await this.prisma.model.workspaceIntegration.count(
      {
        where: {
          workspaceId: workspace.id,
        },
      }
    );

    const result: WorkspaceWithCounts = {
      ...workspace,
      memberCount,
      integrationCount,
    };

    // Add user-specific data if userId provided
    if (userId) {
      result.userRole = await this.permissionService.getUserWorkspaceRole(
        userId,
        workspace.id
      );
      result.userPermissions =
        await this.permissionService.getUserWorkspacePermissions(
          userId,
          workspace.id
        );
    }

    return result;
  }

  private async verifyOrganizationAccess(
    userId: string,
    organizationId: string
  ): Promise<void> {
    const userOrg = await this.prisma.model.organization.findFirst({
      where: {
        id: organizationId,
        users: {
          some: {
            userId,
            disabled: false,
          },
        },
      },
    });

    if (!userOrg) {
      throw new ForbiddenException(WORKSPACE_ERRORS.ORGANIZATION_ACCESS_DENIED);
    }
  }
}
