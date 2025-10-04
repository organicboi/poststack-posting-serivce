import {
  IsString,
  IsOptional,
  IsBoolean,
  IsUUID,
  IsNotEmpty,
  MaxLength,
  IsEnum,
  IsArray,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { WorkspaceRole, WorkspacePermission } from '@prisma/client';

export class CreateWorkspaceDto {
  @ApiProperty({
    description: 'Name of the workspace',
    example: 'Marketing Team Workspace',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @ApiPropertyOptional({
    description: 'Description of the workspace',
    example: 'Workspace for marketing team social media accounts',
  })
  @IsString()
  @IsOptional()
  @MaxLength(500)
  description?: string;

  @ApiProperty({
    description: 'Organization ID this workspace belongs to',
    example: 'uuid-string',
  })
  @IsUUID()
  organizationId: string;
}

export class UpdateWorkspaceDto {
  @ApiPropertyOptional({
    description: 'Name of the workspace',
    example: 'Updated Marketing Team Workspace',
  })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  name?: string;

  @ApiPropertyOptional({
    description: 'Description of the workspace',
    example: 'Updated description for marketing team workspace',
  })
  @IsString()
  @IsOptional()
  @MaxLength(500)
  description?: string;
}

export class WorkspaceResponseDto {
  @ApiProperty({ description: 'Workspace ID' })
  id: string;

  @ApiProperty({ description: 'Workspace name' })
  name: string;

  @ApiPropertyOptional({ description: 'Workspace description' })
  description?: string;

  @ApiProperty({ description: 'Is this the default workspace' })
  isDefault: boolean;

  @ApiProperty({ description: 'Organization ID' })
  organizationId: string;

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt: Date;

  @ApiProperty({ description: 'Last update timestamp' })
  updatedAt: Date;

  @ApiPropertyOptional({ description: 'Number of members in workspace' })
  memberCount?: number;

  @ApiPropertyOptional({ description: 'Number of integrations in workspace' })
  integrationCount?: number;
}

export class InviteWorkspaceMemberDto {
  @ApiProperty({
    description: 'Email of the user to invite',
    example: 'user@example.com',
  })
  @IsString()
  @IsNotEmpty()
  email: string;

  @ApiProperty({
    description: 'Role to assign to the member',
    enum: WorkspaceRole,
    example: WorkspaceRole.EDITOR,
  })
  @IsEnum(WorkspaceRole)
  role: WorkspaceRole;

  @ApiPropertyOptional({
    description: 'Specific permissions to grant',
    type: [String],
    enum: WorkspacePermission,
  })
  @IsArray()
  @IsEnum(WorkspacePermission, { each: true })
  @IsOptional()
  permissions?: WorkspacePermission[];
}

export class UpdateWorkspaceMemberDto {
  @ApiPropertyOptional({
    description: 'New role for the member',
    enum: WorkspaceRole,
  })
  @IsEnum(WorkspaceRole)
  @IsOptional()
  role?: WorkspaceRole;

  @ApiPropertyOptional({
    description: 'Updated permissions for the member',
    type: [String],
    enum: WorkspacePermission,
  })
  @IsArray()
  @IsEnum(WorkspacePermission, { each: true })
  @IsOptional()
  permissions?: WorkspacePermission[];
}

export class WorkspaceMemberResponseDto {
  @ApiProperty({ description: 'Member ID' })
  id: string;

  @ApiProperty({ description: 'User ID' })
  userId: string;

  @ApiProperty({ description: 'Workspace ID' })
  workspaceId: string;

  @ApiProperty({ description: 'Member role', enum: WorkspaceRole })
  role: WorkspaceRole;

  @ApiProperty({ description: 'Member permissions', type: [String] })
  permissions: WorkspacePermission[];

  @ApiPropertyOptional({ description: 'Who invited this member' })
  invitedBy?: string;

  @ApiPropertyOptional({ description: 'When the invitation was sent' })
  invitedAt?: Date;

  @ApiPropertyOptional({ description: 'When the member joined' })
  joinedAt?: Date;

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt: Date;

  @ApiProperty({ description: 'User information' })
  user: {
    id: string;
    name?: string;
    email: string;
    picture?: string;
  };
}

export class AssignIntegrationToWorkspaceDto {
  @ApiProperty({
    description: 'Integration ID to assign to workspace',
    example: 'uuid-string',
  })
  @IsUUID()
  integrationId: string;
}

export class WorkspaceIntegrationResponseDto {
  @ApiProperty({ description: 'Assignment ID' })
  id: string;

  @ApiProperty({ description: 'Workspace ID' })
  workspaceId: string;

  @ApiProperty({ description: 'Integration ID' })
  integrationId: string;

  @ApiProperty({ description: 'Assignment timestamp' })
  createdAt: Date;

  @ApiProperty({ description: 'Integration details' })
  integration: {
    id: string;
    name: string;
    picture?: string;
    providerIdentifier: string;
    type: string;
  };
}
