import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { WorkspaceRole, WorkspacePermission } from '@prisma/client';
import { PrismaRepository } from '../../database/prisma/prisma.service';
import { WorkspacePermissionService } from './workspace-permission.service';
import { NotificationService } from '../../database/prisma/notifications/notification.service';
import { AuthService } from '../../helpers/auth/auth.service';
import dayjs from 'dayjs';
import { makeId } from '../../services/make.is';
import {
  IWorkspaceMemberService,
  InviteMemberData,
  UpdateMemberData,
  WorkspaceMemberWithUser,
  WORKSPACE_ERRORS,
} from '../../dtos/workspace';

@Injectable()
export class WorkspaceMemberService implements IWorkspaceMemberService {
  constructor(
    private readonly prisma: PrismaRepository<
      'workspaceMember' | 'user' | 'workspace'
    >,
    private readonly permissionService: WorkspacePermissionService,
    private readonly notificationService: NotificationService
  ) {}

  async inviteMember(
    workspaceId: string,
    inviterUserId: string,
    data: InviteMemberData
  ): Promise<WorkspaceMemberWithUser> {
    // Check if inviter has permission
    await this.permissionService.requirePermission(
      inviterUserId,
      workspaceId,
      WorkspacePermission.MEMBER_INVITE
    );

    // Find user by email
    const user = await this.prisma.model.user.findFirst({
      where: { email: data.email },
    });

    if (!user) {
      throw new NotFoundException(WORKSPACE_ERRORS.USER_NOT_FOUND);
    }

    // Check if user is already a member
    const existingMember = await this.prisma.model.workspaceMember.findFirst({
      where: {
        userId: user.id,
        workspaceId,
        deletedAt: null,
      },
    });

    if (existingMember) {
      throw new BadRequestException(WORKSPACE_ERRORS.USER_ALREADY_MEMBER);
    }

    // Verify workspace exists
    const workspace = await this.prisma.model.workspace.findFirst({
      where: { id: workspaceId, deletedAt: null },
    });

    if (!workspace) {
      throw new NotFoundException(WORKSPACE_ERRORS.WORKSPACE_NOT_FOUND);
    }

    // Create member invitation
    const permissions =
      data.permissions ||
      WorkspacePermissionService.getDefaultPermissionsForRole(data.role);

    const member = await this.prisma.model.workspaceMember.create({
      data: {
        userId: user.id,
        workspaceId,
        role: data.role,
        permissions:
          WorkspacePermissionService.serializePermissions(permissions),
        invitedBy: inviterUserId,
        invitedAt: new Date(),
      },
    });

    return this.enrichMemberWithUser(member);
  }

  async updateMember(
    workspaceId: string,
    userId: string,
    data: UpdateMemberData,
    updaterUserId: string
  ): Promise<WorkspaceMemberWithUser> {
    // Check if updater has permission
    await this.permissionService.requirePermission(
      updaterUserId,
      workspaceId,
      WorkspacePermission.MEMBER_MANAGE
    );

    const member = await this.prisma.model.workspaceMember.findFirst({
      where: {
        userId,
        workspaceId,
        deletedAt: null,
      },
    });

    if (!member) {
      throw new NotFoundException(WORKSPACE_ERRORS.MEMBER_NOT_FOUND);
    }

    // Cannot modify owner unless you are owner
    if (member.role === WorkspaceRole.OWNER) {
      await this.permissionService.requireOwnership(updaterUserId, workspaceId);
    }

    // If changing role, update permissions accordingly
    let permissions = data.permissions;
    if (data.role && !data.permissions) {
      permissions = WorkspacePermissionService.getDefaultPermissionsForRole(
        data.role
      );
    }

    const updatedMember = await this.prisma.model.workspaceMember.update({
      where: { id: member.id },
      data: {
        role: data.role,
        permissions: permissions
          ? WorkspacePermissionService.serializePermissions(permissions)
          : undefined,
      },
    });

    return this.enrichMemberWithUser(updatedMember);
  }

  async removeMember(
    workspaceId: string,
    userId: string,
    removerUserId: string
  ): Promise<void> {
    const member = await this.prisma.model.workspaceMember.findFirst({
      where: {
        userId,
        workspaceId,
        deletedAt: null,
      },
    });

    if (!member) {
      throw new NotFoundException(WORKSPACE_ERRORS.MEMBER_NOT_FOUND);
    }

    // Cannot remove owner
    if (member.role === WorkspaceRole.OWNER) {
      throw new BadRequestException(WORKSPACE_ERRORS.CANNOT_REMOVE_OWNER);
    }

    // Check permissions - can remove yourself or if you have MEMBER_MANAGE permission
    if (userId !== removerUserId) {
      await this.permissionService.requirePermission(
        removerUserId,
        workspaceId,
        WorkspacePermission.MEMBER_MANAGE
      );
    }

    // Soft delete the member
    await this.prisma.model.workspaceMember.update({
      where: { id: member.id },
      data: { deletedAt: new Date() },
    });
  }

  async getWorkspaceMembers(
    workspaceId: string,
    requestUserId: string
  ): Promise<WorkspaceMemberWithUser[]> {
    await this.permissionService.requireMembership(requestUserId, workspaceId);

    const members = await this.prisma.model.workspaceMember.findMany({
      where: {
        workspaceId,
        deletedAt: null,
      },
      orderBy: [
        { role: 'asc' }, // Owner first, then Admin, Editor, Viewer
        { createdAt: 'asc' },
      ],
    });

    return Promise.all(
      members.map((member) => this.enrichMemberWithUser(member))
    );
  }

  async getMemberDetails(
    workspaceId: string,
    userId: string
  ): Promise<WorkspaceMemberWithUser | null> {
    const member = await this.prisma.model.workspaceMember.findFirst({
      where: {
        userId,
        workspaceId,
        deletedAt: null,
      },
    });

    if (!member) return null;

    return this.enrichMemberWithUser(member);
  }

  async acceptInvitation(
    workspaceId: string,
    userId: string
  ): Promise<WorkspaceMemberWithUser> {
    const member = await this.prisma.model.workspaceMember.findFirst({
      where: {
        userId,
        workspaceId,
        deletedAt: null,
        joinedAt: null, // Not yet joined
      },
    });

    if (!member) {
      throw new NotFoundException(WORKSPACE_ERRORS.MEMBER_NOT_FOUND);
    }

    const updatedMember = await this.prisma.model.workspaceMember.update({
      where: { id: member.id },
      data: { joinedAt: new Date() },
    });

    return this.enrichMemberWithUser(updatedMember);
  }

  async getWorkspaceMemberByUserId(
    workspaceId: string,
    userId: string
  ): Promise<WorkspaceMemberWithUser | null> {
    return this.getMemberDetails(workspaceId, userId);
  }

  async getUserPendingInvitations(
    userId: string
  ): Promise<WorkspaceMemberWithUser[]> {
    const invitations = await this.prisma.model.workspaceMember.findMany({
      where: {
        userId,
        deletedAt: null,
        joinedAt: null, // Pending invitations
      },
      include: {
        workspace: {
          select: {
            id: true,
            name: true,
            description: true,
            organization: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
      orderBy: { invitedAt: 'desc' },
    });

    return Promise.all(
      invitations.map((invitation) => this.enrichMemberWithUser(invitation))
    );
  }

  async inviteWithLink(
    workspaceId: string,
    inviterUserId: string,
    data: {
      email: string;
      role: WorkspaceRole;
      permissions?: WorkspacePermission[];
      sendEmail: boolean;
    }
  ): Promise<{ url: string }> {
    // Check if inviter has permission
    await this.permissionService.requirePermission(
      inviterUserId,
      workspaceId,
      WorkspacePermission.MEMBER_INVITE
    );

    // Verify workspace exists
    const workspace = await this.prisma.model.workspace.findFirst({
      where: { id: workspaceId, deletedAt: null },
    });

    if (!workspace) {
      throw new NotFoundException(WORKSPACE_ERRORS.WORKSPACE_NOT_FOUND);
    }

    // Create invitation token with time limit
    const timeLimit = dayjs().add(1, 'hour').format('YYYY-MM-DD HH:mm:ss');
    const id = makeId(5);

    const inviteToken = {
      email: data.email,
      role: data.role,
      permissions:
        data.permissions ||
        WorkspacePermissionService.getDefaultPermissionsForRole(data.role),
      workspaceId,
      timeLimit,
      id,
    };

    // Sign JWT token
    const tokenString = AuthService.signJWT(inviteToken);
    const url = process.env.FRONTEND_URL + `/?workspace=${tokenString}`;

    // Send email if requested
    if (data.sendEmail) {
      // Find user by email
      const user = await this.prisma.model.user.findFirst({
        where: { email: data.email },
      });

      // Send email invitation
      await this.notificationService.sendEmail(
        data.email,
        'You have been invited to join a workspace',
        `You have been invited to join the "${workspace.name}" workspace. Click <a href="${url}">here</a> to join.<br />The link will expire in 1 hour.`
      );

      // If user already exists, create a pending invitation
      if (user) {
        await this.createPendingInvitation(
          user.id,
          workspaceId,
          data.role,
          data.permissions,
          inviterUserId
        );
      }
    }

    return { url };
  }

  async acceptTokenInvitation(
    token: string,
    userId: string
  ): Promise<WorkspaceMemberWithUser> {
    try {
      // Verify and decode the token
      const decoded = AuthService.verifyJWT(token);

      // Check if token is expired
      if (dayjs(decoded.timeLimit).isBefore(dayjs())) {
        throw new BadRequestException('Invitation link has expired');
      }

      // Check if workspace exists
      const workspace = await this.prisma.model.workspace.findFirst({
        where: { id: decoded.workspaceId, deletedAt: null },
      });

      if (!workspace) {
        throw new NotFoundException(WORKSPACE_ERRORS.WORKSPACE_NOT_FOUND);
      }

      // Check if user is already a member
      const existingMember = await this.prisma.model.workspaceMember.findFirst({
        where: {
          userId,
          workspaceId: decoded.workspaceId,
          deletedAt: null,
        },
      });

      if (existingMember) {
        // If they're already a full member, return their membership
        if (existingMember.joinedAt) {
          return this.enrichMemberWithUser(existingMember);
        }

        // If they have a pending invitation, accept it
        const updatedMember = await this.prisma.model.workspaceMember.update({
          where: { id: existingMember.id },
          data: { joinedAt: new Date() },
        });

        return this.enrichMemberWithUser(updatedMember);
      }

      // Create new membership
      const permissions =
        decoded.permissions ||
        WorkspacePermissionService.getDefaultPermissionsForRole(decoded.role);

      const member = await this.prisma.model.workspaceMember.create({
        data: {
          userId,
          workspaceId: decoded.workspaceId,
          role: decoded.role,
          permissions:
            WorkspacePermissionService.serializePermissions(permissions),
          invitedAt: new Date(),
          joinedAt: new Date(), // Automatically joined
        },
      });

      return this.enrichMemberWithUser(member);
    } catch (error) {
      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }
      throw new BadRequestException('Invalid invitation token');
    }
  }

  // Helper method to create pending invitation
  private async createPendingInvitation(
    userId: string,
    workspaceId: string,
    role: WorkspaceRole,
    permissions?: WorkspacePermission[],
    invitedBy?: string
  ): Promise<void> {
    const serializedPermissions = permissions
      ? WorkspacePermissionService.serializePermissions(permissions)
      : WorkspacePermissionService.serializePermissions(
          WorkspacePermissionService.getDefaultPermissionsForRole(role)
        );

    await this.prisma.model.workspaceMember.create({
      data: {
        userId,
        workspaceId,
        role,
        permissions: serializedPermissions,
        invitedBy,
        invitedAt: new Date(),
        // joinedAt will be null until they accept the invitation
      },
    });
  }

  private async enrichMemberWithUser(
    member: any
  ): Promise<WorkspaceMemberWithUser> {
    const user = await this.prisma.model.user.findUnique({
      where: { id: member.userId },
      select: {
        id: true,
        name: true,
        email: true,
        picture: {
          select: {
            path: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException(WORKSPACE_ERRORS.USER_NOT_FOUND);
    }

    return {
      id: member.id,
      userId: member.userId,
      workspaceId: member.workspaceId,
      role: member.role,
      permissions: this.parsePermissions(member.permissions),
      invitedBy: member.invitedBy,
      invitedAt: member.invitedAt,
      joinedAt: member.joinedAt,
      createdAt: member.createdAt,
      updatedAt: member.updatedAt,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        picture: user.picture?.path,
      },
    };
  }

  private parsePermissions(permissionsJson: string): WorkspacePermission[] {
    try {
      const permissions = JSON.parse(permissionsJson);
      return Array.isArray(permissions) ? permissions : [];
    } catch {
      return [];
    }
  }
}
