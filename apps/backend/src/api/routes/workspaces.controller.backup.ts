import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import * as Sentry from '@sentry/nextjs';

const { logger } = Sentry;
import { User, Organization } from '@prisma/client';
import { GetUserFromRequest } from '@gitroom/nestjs-libraries/user/user.from.request';
import { GetOrgFromRequest } from '@gitroom/nestjs-libraries/user/org.from.request';
import {
  WorkspaceService,
  WorkspaceMemberService,
  WorkspaceIntegrationService,
} from '@gitroom/nestjs-libraries/services/workspace';
import {
  CreateWorkspaceDto,
  UpdateWorkspaceDto,
  InviteWorkspaceMemberDto,
  UpdateWorkspaceMemberDto,
  AssignIntegrationToWorkspaceDto,
  WorkspaceResponseDto,
  WorkspaceMemberResponseDto,
  WorkspaceIntegrationResponseDto,
} from '@gitroom/nestjs-libraries/dtos/workspace';

@ApiTags('Workspaces')
@Controller('/workspaces')
export class WorkspacesController {
  constructor(
    private readonly workspaceService: WorkspaceService,
    private readonly memberService: WorkspaceMemberService,
    private readonly integrationService: WorkspaceIntegrationService
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a new workspace' })
  @ApiResponse({
    status: 201,
    description: 'Workspace created successfully',
    type: WorkspaceResponseDto,
  })
  async createWorkspace(
    @Body() createWorkspaceDto: CreateWorkspaceDto,
    @GetUserFromRequest() user: User
  ): Promise<WorkspaceResponseDto> {
    try {
      logger.info('POST /workspaces - Creating new workspace', {
        userId: user.id,
        workspaceName: createWorkspaceDto.name,
      });

      const result = await this.workspaceService.createWorkspace({
        ...createWorkspaceDto,
        creatorUserId: user.id,
      });

      logger.info('POST /workspaces - Workspace created successfully', {
        workspaceId: result.id,
        userId: user.id,
        workspaceName: result.name,
      });

      return result;
    } catch (error) {
      logger.error('POST /workspaces - Failed to create workspace', {
        userId: user.id,
        workspaceName: createWorkspaceDto.name,
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
      });
      throw error;
    }
  }

  @Get()
  @ApiOperation({ summary: 'Get user workspaces' })
  @ApiQuery({
    name: 'organizationId',
    required: false,
    description: 'Filter by organization ID',
  })
  @ApiResponse({
    status: 200,
    description: 'Workspaces retrieved successfully',
    type: [WorkspaceResponseDto],
  })
  async getUserWorkspaces(
    @GetUserFromRequest() user: User,
    @Query('organizationId') organizationId?: string
  ): Promise<WorkspaceResponseDto[]> {
    try {
      logger.info('GET /workspaces - Fetching user workspaces', {
        userId: user.id,
        organizationId: organizationId || 'all',
      });

      const result = await this.workspaceService.getUserWorkspaces(
        user.id,
        organizationId
      );

      logger.info('GET /workspaces - Workspaces retrieved successfully', {
        userId: user.id,
        workspaceCount: result.length,
        organizationId: organizationId || 'all',
      });

      return result;
    } catch (error) {
      logger.error('GET /workspaces - Failed to fetch user workspaces', {
        userId: user.id,
        organizationId: organizationId || 'all',
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
      });
      throw error;
    }
  }

  @Get('/current-org')
  @ApiOperation({ summary: 'Get workspaces for current organization' })
  @ApiResponse({
    status: 200,
    description: 'Organization workspaces retrieved successfully',
    type: [WorkspaceResponseDto],
  })
  async getCurrentOrgWorkspaces(
    @GetUserFromRequest() user: User,
    @GetOrgFromRequest() organization: Organization
  ): Promise<WorkspaceResponseDto[]> {
    try {
      logger.info(
        'GET /workspaces/current-org - Fetching organization workspaces',
        {
          userId: user.id,
          organizationId: organization.id,
          organizationName: organization.name,
        }
      );

      const result = await this.workspaceService.getUserWorkspaces(
        user.id,
        organization.id
      );

      logger.info(
        'GET /workspaces/current-org - Organization workspaces retrieved',
        {
          userId: user.id,
          organizationId: organization.id,
          workspaceCount: result.length,
        }
      );

      return result;
    } catch (error) {
      logger.error(
        'GET /workspaces/current-org - Failed to fetch organization workspaces',
        {
          userId: user.id,
          organizationId: organization.id,
          error: error instanceof Error ? error.message : 'Unknown error',
          stack: error instanceof Error ? error.stack : undefined,
        }
      );
      throw error;
    }
  }

  @Get('/default')
  @ApiOperation({ summary: 'Get default workspace for organization' })
  @ApiResponse({
    status: 200,
    description: 'Default workspace retrieved successfully',
    type: WorkspaceResponseDto,
  })
  async getDefaultWorkspace(
    @GetOrgFromRequest() organization: Organization
  ): Promise<WorkspaceResponseDto | null> {
    try {
      logger.info('GET /workspaces/default - Fetching default workspace', {
        organizationId: organization.id,
        organizationName: organization.name,
      });

      const result = await this.workspaceService.getDefaultWorkspace(
        organization.id
      );

      logger.info('GET /workspaces/default - Default workspace retrieved', {
        organizationId: organization.id,
        workspaceId: result?.id || null,
        workspaceName: result?.name || null,
      });

      return result;
    } catch (error) {
      logger.error(
        'GET /workspaces/default - Failed to fetch default workspace',
        {
          organizationId: organization.id,
          error: error instanceof Error ? error.message : 'Unknown error',
          stack: error instanceof Error ? error.stack : undefined,
        }
      );
      throw error;
    }
  }

  @Get('/:id')
  @ApiOperation({ summary: 'Get workspace by ID' })
  @ApiParam({ name: 'id', description: 'Workspace ID' })
  @ApiResponse({
    status: 200,
    description: 'Workspace retrieved successfully',
    type: WorkspaceResponseDto,
  })
  async getWorkspaceById(
    @Param('id') id: string,
    @GetUserFromRequest() user: User
  ): Promise<WorkspaceResponseDto | null> {
    try {
      logger.info('GET /workspaces/:id - Fetching workspace by ID', {
        workspaceId: id,
        userId: user.id,
      });

      const result = await this.workspaceService.getWorkspaceById(id, user.id);

      logger.info('GET /workspaces/:id - Workspace retrieved successfully', {
        workspaceId: id,
        userId: user.id,
        found: !!result,
        workspaceName: result?.name || null,
      });

      return result;
    } catch (error) {
      logger.error('GET /workspaces/:id - Failed to fetch workspace', {
        workspaceId: id,
        userId: user.id,
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
      });
      throw error;
    }
  }

  @Put('/:id')
  @ApiOperation({ summary: 'Update workspace' })
  @ApiParam({ name: 'id', description: 'Workspace ID' })
  @ApiResponse({
    status: 200,
    description: 'Workspace updated successfully',
    type: WorkspaceResponseDto,
  })
  async updateWorkspace(
    @Param('id') id: string,
    @Body() updateWorkspaceDto: UpdateWorkspaceDto,
    @GetUserFromRequest() user: User
  ): Promise<WorkspaceResponseDto> {
    try {
      logger.info('PUT /workspaces/:id - Updating workspace', {
        workspaceId: id,
        userId: user.id,
        updateData: {
          name: updateWorkspaceDto.name,
          description: updateWorkspaceDto.description,
        },
      });

      const result = await this.workspaceService.updateWorkspace(
        id,
        updateWorkspaceDto,
        user.id
      );

      logger.info('PUT /workspaces/:id - Workspace updated successfully', {
        workspaceId: id,
        userId: user.id,
        workspaceName: result.name,
      });

      return result;
    } catch (error) {
      logger.error('PUT /workspaces/:id - Failed to update workspace', {
        workspaceId: id,
        userId: user.id,
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
      });
      throw error;
    }
  }

  @Delete('/:id')
  @ApiOperation({ summary: 'Delete workspace' })
  @ApiParam({ name: 'id', description: 'Workspace ID' })
  @ApiResponse({ status: 200, description: 'Workspace deleted successfully' })
  async deleteWorkspace(
    @Param('id') id: string,
    @GetUserFromRequest() user: User
  ): Promise<{ message: string }> {
    try {
      logger.info('DELETE /workspaces/:id - Deleting workspace', {
        workspaceId: id,
        userId: user.id,
      });

      await this.workspaceService.deleteWorkspace(id, user.id);

      logger.info('DELETE /workspaces/:id - Workspace deleted successfully', {
        workspaceId: id,
        userId: user.id,
      });

      return { message: 'Workspace deleted successfully' };
    } catch (error) {
      logger.error('DELETE /workspaces/:id - Failed to delete workspace', {
        workspaceId: id,
        userId: user.id,
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
      });
      throw error;
    }
  }

  // Member Management Endpoints
  @Post('/:id/members')
  @ApiOperation({ summary: 'Invite member to workspace' })
  @ApiParam({ name: 'id', description: 'Workspace ID' })
  @ApiResponse({
    status: 201,
    description: 'Member invited successfully',
    type: WorkspaceMemberResponseDto,
  })
  async inviteMember(
    @Param('id') workspaceId: string,
    @Body() inviteDto: InviteWorkspaceMemberDto,
    @GetUserFromRequest() user: User
  ): Promise<WorkspaceMemberResponseDto> {
    try {
      logger.info(
        'POST /workspaces/:id/members - Inviting member to workspace',
        {
          workspaceId,
          inviterUserId: user.id,
          inviteeEmail: inviteDto.email,
          role: inviteDto.role,
          permissions: inviteDto.permissions,
        }
      );

      const result = await this.memberService.inviteMember(
        workspaceId,
        user.id,
        inviteDto
      );

      logger.info(
        'POST /workspaces/:id/members - Member invited successfully',
        {
          workspaceId,
          inviterUserId: user.id,
          memberId: result.id,
          inviteeEmail: inviteDto.email,
          role: result.role,
        }
      );

      return result;
    } catch (error) {
      logger.error('POST /workspaces/:id/members - Failed to invite member', {
        workspaceId,
        inviterUserId: user.id,
        inviteeEmail: inviteDto.email,
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
      });
      throw error;
    }
  }

  @Get('/:id/members')
  @ApiOperation({ summary: 'Get workspace members' })
  @ApiParam({ name: 'id', description: 'Workspace ID' })
  @ApiResponse({
    status: 200,
    description: 'Members retrieved successfully',
    type: [WorkspaceMemberResponseDto],
  })
  async getWorkspaceMembers(
    @Param('id') workspaceId: string,
    @GetUserFromRequest() user: User
  ): Promise<WorkspaceMemberResponseDto[]> {
    try {
      logger.info('GET /workspaces/:id/members - Fetching workspace members', {
        workspaceId,
        userId: user.id,
      });

      const result = await this.memberService.getWorkspaceMembers(
        workspaceId,
        user.id
      );

      logger.info(
        'GET /workspaces/:id/members - Members retrieved successfully',
        {
          workspaceId,
          userId: user.id,
          memberCount: result.length,
        }
      );

      return result;
    } catch (error) {
      logger.error(
        'GET /workspaces/:id/members - Failed to fetch workspace members',
        {
          workspaceId,
          userId: user.id,
          error: error instanceof Error ? error.message : 'Unknown error',
          stack: error instanceof Error ? error.stack : undefined,
        }
      );
      throw error;
    }
  }

  @Put('/:id/members/:userId')
  @ApiOperation({ summary: 'Update workspace member' })
  @ApiParam({ name: 'id', description: 'Workspace ID' })
  @ApiParam({ name: 'userId', description: 'User ID of the member' })
  @ApiResponse({
    status: 200,
    description: 'Member updated successfully',
    type: WorkspaceMemberResponseDto,
  })
  async updateMember(
    @Param('id') workspaceId: string,
    @Param('userId') userId: string,
    @Body() updateDto: UpdateWorkspaceMemberDto,
    @GetUserFromRequest() user: User
  ): Promise<WorkspaceMemberResponseDto> {
    try {
      logger.info(
        'PUT /workspaces/:id/members/:userId - Updating workspace member',
        {
          workspaceId,
          targetUserId: userId,
          updaterUserId: user.id,
          updateData: {
            role: updateDto.role,
            permissions: updateDto.permissions,
          },
        }
      );

      const result = await this.memberService.updateMember(
        workspaceId,
        userId,
        updateDto,
        user.id
      );

      logger.info(
        'PUT /workspaces/:id/members/:userId - Member updated successfully',
        {
          workspaceId,
          targetUserId: userId,
          updaterUserId: user.id,
          newRole: result.role,
        }
      );

      return result;
    } catch (error) {
      logger.error(
        'PUT /workspaces/:id/members/:userId - Failed to update member',
        {
          workspaceId,
          targetUserId: userId,
          updaterUserId: user.id,
          error: error instanceof Error ? error.message : 'Unknown error',
          stack: error instanceof Error ? error.stack : undefined,
        }
      );
      throw error;
    }
  }

  @Delete('/:id/members/:userId')
  @ApiOperation({ summary: 'Remove member from workspace' })
  @ApiParam({ name: 'id', description: 'Workspace ID' })
  @ApiParam({ name: 'userId', description: 'User ID of the member' })
  @ApiResponse({ status: 200, description: 'Member removed successfully' })
  async removeMember(
    @Param('id') workspaceId: string,
    @Param('userId') userId: string,
    @GetUserFromRequest() user: User
  ): Promise<{ message: string }> {
    try {
      logger.info(
        'DELETE /workspaces/:id/members/:userId - Removing member from workspace',
        {
          workspaceId,
          targetUserId: userId,
          removerUserId: user.id,
        }
      );

      await this.memberService.removeMember(workspaceId, userId, user.id);

      logger.info(
        'DELETE /workspaces/:id/members/:userId - Member removed successfully',
        {
          workspaceId,
          targetUserId: userId,
          removerUserId: user.id,
        }
      );

      return { message: 'Member removed successfully' };
    } catch (error) {
      logger.error(
        'DELETE /workspaces/:id/members/:userId - Failed to remove member',
        {
          workspaceId,
          targetUserId: userId,
          removerUserId: user.id,
          error: error instanceof Error ? error.message : 'Unknown error',
          stack: error instanceof Error ? error.stack : undefined,
        }
      );
      throw error;
    }
  }

  @Post('/:id/accept-invitation')
  @ApiOperation({ summary: 'Accept workspace invitation' })
  @ApiParam({ name: 'id', description: 'Workspace ID' })
  @ApiResponse({
    status: 200,
    description: 'Invitation accepted successfully',
    type: WorkspaceMemberResponseDto,
  })
  async acceptInvitation(
    @Param('id') workspaceId: string,
    @GetUserFromRequest() user: User
  ): Promise<WorkspaceMemberResponseDto> {
    try {
      logger.info(
        'POST /workspaces/:id/accept-invitation - Accepting workspace invitation',
        {
          workspaceId,
          userId: user.id,
        }
      );

      const result = await this.memberService.acceptInvitation(
        workspaceId,
        user.id
      );

      logger.info(
        'POST /workspaces/:id/accept-invitation - Invitation accepted successfully',
        {
          workspaceId,
          userId: user.id,
          memberId: result.id,
          role: result.role,
        }
      );

      return result;
    } catch (error) {
      logger.error(
        'POST /workspaces/:id/accept-invitation - Failed to accept invitation',
        {
          workspaceId,
          userId: user.id,
          error: error instanceof Error ? error.message : 'Unknown error',
          stack: error instanceof Error ? error.stack : undefined,
        }
      );
      throw error;
    }
  }

  // Integration Management Endpoints
  @Post('/:id/integrations')
  @ApiOperation({ summary: 'Assign integration to workspace' })
  @ApiParam({ name: 'id', description: 'Workspace ID' })
  @ApiResponse({
    status: 201,
    description: 'Integration assigned successfully',
    type: WorkspaceIntegrationResponseDto,
  })
  async assignIntegration(
    @Param('id') workspaceId: string,
    @Body() assignDto: AssignIntegrationToWorkspaceDto,
    @GetUserFromRequest() user: User
  ): Promise<WorkspaceIntegrationResponseDto> {
    try {
      logger.info(
        'POST /workspaces/:id/integrations - Assigning integration to workspace',
        {
          workspaceId,
          integrationId: assignDto.integrationId,
          userId: user.id,
        }
      );

      const result = await this.integrationService.assignIntegrationToWorkspace(
        workspaceId,
        assignDto.integrationId,
        user.id
      );

      logger.info(
        'POST /workspaces/:id/integrations - Integration assigned successfully',
        {
          workspaceId,
          integrationId: assignDto.integrationId,
          userId: user.id,
          workspaceIntegrationId: result.id,
        }
      );

      return result;
    } catch (error) {
      logger.error(
        'POST /workspaces/:id/integrations - Failed to assign integration',
        {
          workspaceId,
          integrationId: assignDto.integrationId,
          userId: user.id,
          error: error instanceof Error ? error.message : 'Unknown error',
          stack: error instanceof Error ? error.stack : undefined,
        }
      );
      throw error;
    }
  }

  @Get('/:id/integrations')
  @ApiOperation({ summary: 'Get workspace integrations' })
  @ApiParam({ name: 'id', description: 'Workspace ID' })
  @ApiResponse({
    status: 200,
    description: 'Integrations retrieved successfully',
    type: [WorkspaceIntegrationResponseDto],
  })
  async getWorkspaceIntegrations(
    @Param('id') workspaceId: string,
    @GetUserFromRequest() user: User
  ): Promise<WorkspaceIntegrationResponseDto[]> {
    try {
      logger.info(
        'GET /workspaces/:id/integrations - Fetching workspace integrations',
        {
          workspaceId,
          userId: user.id,
        }
      );

      const result = await this.integrationService.getWorkspaceIntegrations(
        workspaceId,
        user.id
      );

      logger.info(
        'GET /workspaces/:id/integrations - Integrations retrieved successfully',
        {
          workspaceId,
          userId: user.id,
          integrationCount: result.length,
        }
      );

      return result;
    } catch (error) {
      logger.error(
        'GET /workspaces/:id/integrations - Failed to fetch workspace integrations',
        {
          workspaceId,
          userId: user.id,
          error: error instanceof Error ? error.message : 'Unknown error',
          stack: error instanceof Error ? error.stack : undefined,
        }
      );
      throw error;
    }
  }

  @Get('/:id/integrations/available')
  @ApiOperation({ summary: 'Get available integrations for workspace' })
  @ApiParam({ name: 'id', description: 'Workspace ID' })
  @ApiResponse({
    status: 200,
    description: 'Available integrations retrieved successfully',
  })
  async getAvailableIntegrations(
    @Param('id') workspaceId: string,
    @GetUserFromRequest() user: User,
    @GetOrgFromRequest() organization: Organization
  ) {
    try {
      logger.info(
        'GET /workspaces/:id/integrations/available - Fetching available integrations',
        {
          workspaceId,
          userId: user.id,
          organizationId: organization.id,
        }
      );

      const result =
        await this.integrationService.getAvailableIntegrationsForWorkspace(
          workspaceId,
          user.id,
          organization.id
        );

      logger.info(
        'GET /workspaces/:id/integrations/available - Available integrations retrieved',
        {
          workspaceId,
          userId: user.id,
          organizationId: organization.id,
          availableCount: Array.isArray(result) ? result.length : 'unknown',
        }
      );

      return result;
    } catch (error) {
      logger.error(
        'GET /workspaces/:id/integrations/available - Failed to fetch available integrations',
        {
          workspaceId,
          userId: user.id,
          organizationId: organization.id,
          error: error instanceof Error ? error.message : 'Unknown error',
          stack: error instanceof Error ? error.stack : undefined,
        }
      );
      throw error;
    }
  }

  @Delete('/:id/integrations/:integrationId')
  @ApiOperation({ summary: 'Remove integration from workspace' })
  @ApiParam({ name: 'id', description: 'Workspace ID' })
  @ApiParam({ name: 'integrationId', description: 'Integration ID' })
  @ApiResponse({ status: 200, description: 'Integration removed successfully' })
  async removeIntegration(
    @Param('id') workspaceId: string,
    @Param('integrationId') integrationId: string,
    @GetUserFromRequest() user: User
  ): Promise<{ message: string }> {
    try {
      logger.info(
        'DELETE /workspaces/:id/integrations/:integrationId - Removing integration from workspace',
        {
          workspaceId,
          integrationId,
          userId: user.id,
        }
      );

      await this.integrationService.removeIntegrationFromWorkspace(
        workspaceId,
        integrationId,
        user.id
      );

      logger.info(
        'DELETE /workspaces/:id/integrations/:integrationId - Integration removed successfully',
        {
          workspaceId,
          integrationId,
          userId: user.id,
        }
      );

      return { message: 'Integration removed successfully' };
    } catch (error) {
      logger.error(
        'DELETE /workspaces/:id/integrations/:integrationId - Failed to remove integration',
        {
          workspaceId,
          integrationId,
          userId: user.id,
          error: error instanceof Error ? error.message : 'Unknown error',
          stack: error instanceof Error ? error.stack : undefined,
        }
      );
      throw error;
    }
  }

  @Post('/:id/integrations/bulk-assign')
  @ApiOperation({ summary: 'Bulk assign integrations to workspace' })
  @ApiParam({ name: 'id', description: 'Workspace ID' })
  @ApiResponse({
    status: 201,
    description: 'Integrations assigned successfully',
    type: [WorkspaceIntegrationResponseDto],
  })
  async bulkAssignIntegrations(
    @Param('id') workspaceId: string,
    @Body('integrationIds') integrationIds: string[],
    @GetUserFromRequest() user: User
  ): Promise<WorkspaceIntegrationResponseDto[]> {
    try {
      logger.info(
        'POST /workspaces/:id/integrations/bulk-assign - Bulk assigning integrations',
        {
          workspaceId,
          integrationIds,
          integrationCount: integrationIds?.length || 0,
          userId: user.id,
        }
      );

      const result = await this.integrationService.bulkAssignIntegrations(
        workspaceId,
        integrationIds,
        user.id
      );

      logger.info(
        'POST /workspaces/:id/integrations/bulk-assign - Integrations assigned successfully',
        {
          workspaceId,
          userId: user.id,
          assignedCount: result.length,
          assignedIntegrationIds: result.map((r) => r.integrationId),
        }
      );

      return result;
    } catch (error) {
      logger.error(
        'POST /workspaces/:id/integrations/bulk-assign - Failed to bulk assign integrations',
        {
          workspaceId,
          integrationIds,
          userId: user.id,
          error: error instanceof Error ? error.message : 'Unknown error',
          stack: error instanceof Error ? error.stack : undefined,
        }
      );
      throw error;
    }
  }
}

// User workspace invitations controller
@ApiTags('User Workspace Invitations')
@Controller('/user/workspace-invitations')
export class UserWorkspaceInvitationsController {
  constructor(private readonly memberService: WorkspaceMemberService) {}

  @Get()
  @ApiOperation({ summary: 'Get user pending workspace invitations' })
  @ApiResponse({
    status: 200,
    description: 'Invitations retrieved successfully',
    type: [WorkspaceMemberResponseDto],
  })
  async getPendingInvitations(
    @GetUserFromRequest() user: User
  ): Promise<WorkspaceMemberResponseDto[]> {
    try {
      logger.info(
        'GET /user/workspace-invitations - Fetching pending invitations',
        {
          userId: user.id,
        }
      );

      const result = await this.memberService.getUserPendingInvitations(
        user.id
      );

      logger.info(
        'GET /user/workspace-invitations - Pending invitations retrieved',
        {
          userId: user.id,
          invitationCount: result.length,
        }
      );

      return result;
    } catch (error) {
      logger.error(
        'GET /user/workspace-invitations - Failed to fetch pending invitations',
        {
          userId: user.id,
          error: error instanceof Error ? error.message : 'Unknown error',
          stack: error instanceof Error ? error.stack : undefined,
        }
      );
      throw error;
    }
  }
}
