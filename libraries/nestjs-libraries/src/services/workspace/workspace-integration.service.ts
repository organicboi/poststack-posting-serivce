import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { WorkspacePermission } from '@prisma/client';
import { PrismaRepository } from '../../database/prisma/prisma.service';
import { WorkspacePermissionService } from './workspace-permission.service';
import {
  IWorkspaceIntegrationService,
  WorkspaceIntegrationWithDetails,
  WorkspaceWithCounts,
  WORKSPACE_ERRORS,
} from '../../dtos/workspace';

@Injectable()
export class WorkspaceIntegrationService
  implements IWorkspaceIntegrationService
{
  constructor(
    private readonly prisma: PrismaRepository<
      'workspaceIntegration' | 'integration' | 'workspace' | 'workspaceMember'
    >,
    private readonly permissionService: WorkspacePermissionService
  ) {}

  async assignIntegrationToWorkspace(
    workspaceId: string,
    integrationId: string,
    userId: string
  ): Promise<WorkspaceIntegrationWithDetails> {
    // Check if user has permission
    await this.permissionService.requirePermission(
      userId,
      workspaceId,
      WorkspacePermission.INTEGRATION_MANAGE
    );

    // Verify integration exists and user has access to it
    const integration = await this.verifyIntegrationAccess(
      userId,
      integrationId
    );

    // Check if integration is already assigned to this workspace
    const existingAssignment =
      await this.prisma.model.workspaceIntegration.findFirst({
        where: {
          workspaceId,
          integrationId,
        },
      });

    if (existingAssignment) {
      throw new BadRequestException(
        WORKSPACE_ERRORS.INTEGRATION_ALREADY_ASSIGNED
      );
    }

    // Create the assignment
    const assignment = await this.prisma.model.workspaceIntegration.create({
      data: {
        workspaceId,
        integrationId,
      },
    });

    return this.enrichAssignmentWithDetails(assignment);
  }

  async removeIntegrationFromWorkspace(
    workspaceId: string,
    integrationId: string,
    userId: string
  ): Promise<void> {
    // Check if user has permission
    await this.permissionService.requirePermission(
      userId,
      workspaceId,
      WorkspacePermission.INTEGRATION_MANAGE
    );

    const assignment = await this.prisma.model.workspaceIntegration.findFirst({
      where: {
        workspaceId,
        integrationId,
      },
    });

    if (!assignment) {
      throw new NotFoundException(WORKSPACE_ERRORS.INTEGRATION_NOT_ASSIGNED);
    }

    await this.prisma.model.workspaceIntegration.delete({
      where: { id: assignment.id },
    });
  }

  async getWorkspaceIntegrations(
    workspaceId: string,
    userId: string
  ): Promise<WorkspaceIntegrationWithDetails[]> {
    // Verify user has access to workspace
    await this.permissionService.requireMembership(userId, workspaceId);

    const assignments = await this.prisma.model.workspaceIntegration.findMany({
      where: { workspaceId },
      orderBy: { createdAt: 'desc' },
    });

    return Promise.all(
      assignments.map((assignment) =>
        this.enrichAssignmentWithDetails(assignment)
      )
    );
  }

  async isIntegrationAssignedToWorkspace(
    workspaceId: string,
    integrationId: string
  ): Promise<boolean> {
    const assignment = await this.prisma.model.workspaceIntegration.findFirst({
      where: {
        workspaceId,
        integrationId,
      },
    });

    return !!assignment;
  }

  async getIntegrationWorkspaces(
    integrationId: string,
    userId: string
  ): Promise<WorkspaceWithCounts[]> {
    // Verify user has access to integration
    await this.verifyIntegrationAccess(userId, integrationId);

    const assignments = await this.prisma.model.workspaceIntegration.findMany({
      where: { integrationId },
      include: {
        workspace: {
          include: {
            members: {
              where: {
                userId,
                deletedAt: null,
              },
            },
          },
        },
      },
    });

    // Filter workspaces where user is a member and enrich with counts
    const accessibleWorkspaces = assignments
      .filter((assignment) => assignment.workspace.members.length > 0)
      .map((assignment) => assignment.workspace);

    return Promise.all(
      accessibleWorkspaces.map((workspace) =>
        this.enrichWorkspaceWithCounts(workspace, userId)
      )
    );
  }

  async getAvailableIntegrationsForWorkspace(
    workspaceId: string,
    userId: string,
    organizationId: string
  ): Promise<any[]> {
    // Verify user has access to workspace
    await this.permissionService.requireMembership(userId, workspaceId);

    // Get all integrations in the organization
    const allIntegrations = await this.prisma.model.integration.findMany({
      where: {
        organizationId,
        deletedAt: null,
        disabled: false,
      },
      select: {
        id: true,
        name: true,
        picture: true,
        providerIdentifier: true,
        type: true,
      },
    });

    // Get currently assigned integrations
    const assignedIntegrations =
      await this.prisma.model.workspaceIntegration.findMany({
        where: { workspaceId },
        select: { integrationId: true },
      });

    const assignedIds = new Set(
      assignedIntegrations.map((a) => a.integrationId)
    );

    // Return integrations not yet assigned to this workspace
    return allIntegrations.filter(
      (integration) => !assignedIds.has(integration.id)
    );
  }

  async bulkAssignIntegrations(
    workspaceId: string,
    integrationIds: string[],
    userId: string
  ): Promise<WorkspaceIntegrationWithDetails[]> {
    // Check if user has permission
    await this.permissionService.requirePermission(
      userId,
      workspaceId,
      WorkspacePermission.INTEGRATION_MANAGE
    );

    const results: WorkspaceIntegrationWithDetails[] = [];

    for (const integrationId of integrationIds) {
      try {
        const assignment = await this.assignIntegrationToWorkspace(
          workspaceId,
          integrationId,
          userId
        );
        results.push(assignment);
      } catch (error) {
        // Continue with other integrations if one fails
        console.warn(
          `Failed to assign integration ${integrationId} to workspace ${workspaceId}:`,
          error instanceof Error ? error.message : String(error)
        );
      }
    }

    return results;
  }

  async migrateIntegrationsToDefaultWorkspace(
    organizationId: string,
    defaultWorkspaceId: string
  ): Promise<void> {
    // Get all integrations for the organization
    const integrations = await this.prisma.model.integration.findMany({
      where: {
        organizationId,
        deletedAt: null,
      },
      select: { id: true },
    });

    // Assign all integrations to the default workspace
    const assignments = integrations.map((integration) => ({
      workspaceId: defaultWorkspaceId,
      integrationId: integration.id,
    }));

    if (assignments.length > 0) {
      await this.prisma.model.workspaceIntegration.createMany({
        data: assignments,
        skipDuplicates: true,
      });
    }
  }

  private async verifyIntegrationAccess(
    userId: string,
    integrationId: string
  ): Promise<any> {
    const integration = await this.prisma.model.integration.findFirst({
      where: {
        id: integrationId,
        deletedAt: null,
        organization: {
          users: {
            some: {
              userId,
              disabled: false,
            },
          },
        },
      },
    });

    if (!integration) {
      throw new NotFoundException(WORKSPACE_ERRORS.INTEGRATION_NOT_FOUND);
    }

    return integration;
  }

  private async enrichAssignmentWithDetails(
    assignment: any
  ): Promise<WorkspaceIntegrationWithDetails> {
    const integration = await this.prisma.model.integration.findUnique({
      where: { id: assignment.integrationId },
      select: {
        id: true,
        name: true,
        picture: true,
        providerIdentifier: true,
        type: true,
      },
    });

    if (!integration) {
      throw new NotFoundException(WORKSPACE_ERRORS.INTEGRATION_NOT_FOUND);
    }

    return {
      id: assignment.id,
      workspaceId: assignment.workspaceId,
      integrationId: assignment.integrationId,
      createdAt: assignment.createdAt,
      integration,
    };
  }

  private async enrichWorkspaceWithCounts(
    workspace: any,
    userId: string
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
      id: workspace.id,
      name: workspace.name,
      description: workspace.description,
      isDefault: workspace.isDefault,
      organizationId: workspace.organizationId,
      createdAt: workspace.createdAt,
      updatedAt: workspace.updatedAt,
      deletedAt: workspace.deletedAt,
      memberCount,
      integrationCount,
    };

    // Add user-specific data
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
}
