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
    return this.workspaceService.createWorkspace({
      ...createWorkspaceDto,
      creatorUserId: user.id,
    });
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
    return this.workspaceService.getUserWorkspaces(user.id, organizationId);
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
    return this.workspaceService.getUserWorkspaces(user.id, organization.id);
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
    return this.workspaceService.getDefaultWorkspace(organization.id);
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
    return this.workspaceService.getWorkspaceById(id, user.id);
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
    return this.workspaceService.updateWorkspace(
      id,
      updateWorkspaceDto,
      user.id
    );
  }

  @Delete('/:id')
  @ApiOperation({ summary: 'Delete workspace' })
  @ApiParam({ name: 'id', description: 'Workspace ID' })
  @ApiResponse({ status: 200, description: 'Workspace deleted successfully' })
  async deleteWorkspace(
    @Param('id') id: string,
    @GetUserFromRequest() user: User
  ): Promise<{ message: string }> {
    await this.workspaceService.deleteWorkspace(id, user.id);
    return { message: 'Workspace deleted successfully' };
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
    return this.memberService.inviteMember(workspaceId, user.id, inviteDto);
  }

  @Post('/:id/members/invite-with-link')
  @ApiOperation({ summary: 'Invite member to workspace with link or email' })
  @ApiParam({ name: 'id', description: 'Workspace ID' })
  @ApiResponse({
    status: 201,
    description: 'Invitation link generated successfully',
    type: Object,
  })
  async inviteMemberWithLink(
    @Param('id') workspaceId: string,
    @Body()
    inviteDto: {
      email: string;
      role: WorkspaceRole;
      permissions?: WorkspacePermission[];
      sendEmail: boolean;
    },
    @GetUserFromRequest() user: User
  ): Promise<{ url: string }> {
    return this.memberService.inviteWithLink(workspaceId, user.id, inviteDto);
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
    return this.memberService.getWorkspaceMembers(workspaceId, user.id);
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
    return this.memberService.updateMember(
      workspaceId,
      userId,
      updateDto,
      user.id
    );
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
    await this.memberService.removeMember(workspaceId, userId, user.id);
    return { message: 'Member removed successfully' };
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
    return this.memberService.acceptInvitation(workspaceId, user.id);
  }

  @Post('/accept-token-invitation')
  @ApiOperation({ summary: 'Accept workspace invitation from token' })
  @ApiResponse({
    status: 200,
    description: 'Invitation accepted successfully',
    type: WorkspaceMemberResponseDto,
  })
  async acceptTokenInvitation(
    @Body('token') token: string,
    @GetUserFromRequest() user: User
  ): Promise<WorkspaceMemberResponseDto> {
    return this.memberService.acceptTokenInvitation(token, user.id);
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
    return this.integrationService.assignIntegrationToWorkspace(
      workspaceId,
      assignDto.integrationId,
      user.id
    );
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
    return this.integrationService.getWorkspaceIntegrations(
      workspaceId,
      user.id
    );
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
    return this.integrationService.getAvailableIntegrationsForWorkspace(
      workspaceId,
      user.id,
      organization.id
    );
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
    await this.integrationService.removeIntegrationFromWorkspace(
      workspaceId,
      integrationId,
      user.id
    );
    return { message: 'Integration removed successfully' };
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
    return this.integrationService.bulkAssignIntegrations(
      workspaceId,
      integrationIds,
      user.id
    );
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
    return this.memberService.getUserPendingInvitations(user.id);
  }
}
