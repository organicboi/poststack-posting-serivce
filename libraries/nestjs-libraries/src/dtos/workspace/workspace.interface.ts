import { WorkspaceRole, WorkspacePermission } from '@prisma/client';

export interface IWorkspacePermissionService {
  hasPermission(
    userId: string,
    workspaceId: string,
    permission: WorkspacePermission
  ): Promise<boolean>;
  hasAnyPermission(
    userId: string,
    workspaceId: string,
    permissions: WorkspacePermission[]
  ): Promise<boolean>;
  getUserWorkspaceRole(
    userId: string,
    workspaceId: string
  ): Promise<WorkspaceRole | null>;
  getUserWorkspacePermissions(
    userId: string,
    workspaceId: string
  ): Promise<WorkspacePermission[]>;
  isWorkspaceOwner(userId: string, workspaceId: string): Promise<boolean>;
  isWorkspaceMember(userId: string, workspaceId: string): Promise<boolean>;
}

export interface IWorkspaceService {
  createWorkspace(data: CreateWorkspaceData): Promise<WorkspaceWithCounts>;
  getWorkspaceById(
    id: string,
    userId?: string
  ): Promise<WorkspaceWithCounts | null>;
  getUserWorkspaces(
    userId: string,
    organizationId?: string
  ): Promise<WorkspaceWithCounts[]>;
  updateWorkspace(
    id: string,
    data: UpdateWorkspaceData,
    userId: string
  ): Promise<WorkspaceWithCounts>;
  deleteWorkspace(id: string, userId: string): Promise<void>;
  getDefaultWorkspace(
    organizationId: string
  ): Promise<WorkspaceWithCounts | null>;
  createDefaultWorkspace(
    organizationId: string,
    creatorUserId: string
  ): Promise<WorkspaceWithCounts>;
}

export interface IWorkspaceMemberService {
  inviteMember(
    workspaceId: string,
    inviterUserId: string,
    data: InviteMemberData
  ): Promise<WorkspaceMemberWithUser>;
  updateMember(
    workspaceId: string,
    userId: string,
    data: UpdateMemberData,
    updaterUserId: string
  ): Promise<WorkspaceMemberWithUser>;
  removeMember(
    workspaceId: string,
    userId: string,
    removerUserId: string
  ): Promise<void>;
  getWorkspaceMembers(
    workspaceId: string,
    requestUserId: string
  ): Promise<WorkspaceMemberWithUser[]>;
  getMemberDetails(
    workspaceId: string,
    userId: string
  ): Promise<WorkspaceMemberWithUser | null>;
  acceptInvitation(
    workspaceId: string,
    userId: string
  ): Promise<WorkspaceMemberWithUser>;
  getWorkspaceMemberByUserId(
    workspaceId: string,
    userId: string
  ): Promise<WorkspaceMemberWithUser | null>;
}

export interface IWorkspaceIntegrationService {
  assignIntegrationToWorkspace(
    workspaceId: string,
    integrationId: string,
    userId: string
  ): Promise<WorkspaceIntegrationWithDetails>;
  removeIntegrationFromWorkspace(
    workspaceId: string,
    integrationId: string,
    userId: string
  ): Promise<void>;
  getWorkspaceIntegrations(
    workspaceId: string,
    userId: string
  ): Promise<WorkspaceIntegrationWithDetails[]>;
  isIntegrationAssignedToWorkspace(
    workspaceId: string,
    integrationId: string
  ): Promise<boolean>;
  getIntegrationWorkspaces(
    integrationId: string,
    userId: string
  ): Promise<WorkspaceWithCounts[]>;
}

// Data transfer types
export interface CreateWorkspaceData {
  name: string;
  description?: string;
  organizationId: string;
  creatorUserId: string;
  isDefault?: boolean;
}

export interface UpdateWorkspaceData {
  name?: string;
  description?: string;
}

export interface InviteMemberData {
  email: string;
  role: WorkspaceRole;
  permissions?: WorkspacePermission[];
}

export interface UpdateMemberData {
  role?: WorkspaceRole;
  permissions?: WorkspacePermission[];
}

// Response types with computed fields
export interface WorkspaceWithCounts {
  id: string;
  name: string;
  description?: string;
  isDefault: boolean;
  organizationId: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date;
  memberCount?: number;
  integrationCount?: number;
  userRole?: WorkspaceRole;
  userPermissions?: WorkspacePermission[];
}

export interface WorkspaceMemberWithUser {
  id: string;
  userId: string;
  workspaceId: string;
  role: WorkspaceRole;
  permissions: WorkspacePermission[];
  invitedBy?: string;
  invitedAt?: Date;
  joinedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  user: {
    id: string;
    name?: string;
    email: string;
    picture?: string;
  };
}

export interface WorkspaceIntegrationWithDetails {
  id: string;
  workspaceId: string;
  integrationId: string;
  createdAt: Date;
  integration: {
    id: string;
    name: string;
    picture?: string;
    providerIdentifier: string;
    type: string;
  };
}

// Permission constants
export const DEFAULT_ROLE_PERMISSIONS: Record<
  WorkspaceRole,
  WorkspacePermission[]
> = {
  [WorkspaceRole.OWNER]: Object.values(WorkspacePermission),
  [WorkspaceRole.ADMIN]: [
    WorkspacePermission.POST_CREATE,
    WorkspacePermission.POST_EDIT,
    WorkspacePermission.POST_DELETE,
    WorkspacePermission.POST_SCHEDULE,
    WorkspacePermission.ANALYTICS_VIEW,
    WorkspacePermission.INTEGRATION_MANAGE,
    WorkspacePermission.MEMBER_INVITE,
    WorkspacePermission.MEMBER_MANAGE,
  ],
  [WorkspaceRole.EDITOR]: [
    WorkspacePermission.POST_CREATE,
    WorkspacePermission.POST_EDIT,
    WorkspacePermission.POST_SCHEDULE,
    WorkspacePermission.ANALYTICS_VIEW,
  ],
  [WorkspaceRole.VIEWER]: [WorkspacePermission.ANALYTICS_VIEW],
};

export const WORKSPACE_ERRORS = {
  WORKSPACE_NOT_FOUND: 'Workspace not found',
  INSUFFICIENT_PERMISSIONS: 'Insufficient permissions for this action',
  MEMBER_NOT_FOUND: 'Member not found in workspace',
  INTEGRATION_NOT_FOUND: 'Integration not found',
  INTEGRATION_ALREADY_ASSIGNED: 'Integration already assigned to workspace',
  INTEGRATION_NOT_ASSIGNED: 'Integration not assigned to workspace',
  CANNOT_REMOVE_OWNER: 'Cannot remove workspace owner',
  CANNOT_DELETE_DEFAULT_WORKSPACE: 'Cannot delete default workspace',
  USER_ALREADY_MEMBER: 'User is already a member of this workspace',
  USER_NOT_FOUND: 'User not found',
  ORGANIZATION_ACCESS_DENIED: 'Access denied to organization',
} as const;
