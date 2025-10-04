# Workspace Integration Guide

This guide explains how to integrate the workspace system into existing Postiz services and controllers.

## Overview

The workspace system adds an additional layer of organization and permission control to Postiz. Each organization can have multiple workspaces, and content (posts, media, integrations) can be assigned to specific workspaces.

## Key Concepts

### 1. Workspace Hierarchy

```
Organization
├── Workspace 1 (Default)
│   ├── Users (with roles)
│   ├── Integrations
│   └── Content (Posts, Media, etc.)
├── Workspace 2
│   ├── Users (with roles)
│   ├── Integrations
│   └── Content
└── ...
```

### 2. Permission System

- **Roles**: OWNER, ADMIN, EDITOR, VIEWER
- **Permissions**: Granular permissions for specific actions
- **Inheritance**: Role-based permissions + custom permissions

## Migrating Existing Services

### Step 1: Add Workspace Support to Data Models

Most content models now have optional `workspaceId` fields:

```typescript
// Example: Post model now includes
workspaceId?: string;
workspace?: Workspace;
```

### Step 2: Create Workspace-Aware Service Wrappers

Create wrapper services that add workspace permission checking:

```typescript
@Injectable()
export class WorkspaceMediaService {
  constructor(
    private readonly mediaService: MediaService,
    private readonly permissionService: WorkspacePermissionService
  ) {}

  async getMedia(userId: string, workspaceId: string, orgId: string) {
    // Check workspace access
    await this.permissionService.requireMembership(userId, workspaceId);

    // Get media and filter by workspace
    const media = await this.mediaService.getMedia(orgId);
    return media.filter(
      (item) => item.workspaceId === workspaceId || !item.workspaceId
    );
  }

  async uploadMedia(
    userId: string,
    workspaceId: string,
    orgId: string,
    file: any
  ) {
    // Check upload permission
    await this.permissionService.requireMembership(userId, workspaceId);

    // Upload with workspace context
    return this.mediaService.uploadMedia(orgId, file, { workspaceId });
  }
}
```

### Step 3: Update Controllers

Modify controllers to accept workspace context and use workspace-aware services:

```typescript
// BEFORE
@Get('/media')
async getMedia(@GetOrgFromRequest() org: Organization) {
  return this.mediaService.getMedia(org.id);
}

// AFTER
@Get('/media')
async getMedia(
  @GetUserFromRequest() user: User,
  @GetOrgFromRequest() org: Organization,
  @Query('workspaceId') workspaceId: string
) {
  return this.workspaceMediaService.getMedia(user.id, workspaceId, org.id);
}
```

### Step 4: Update Repository Queries

Extend repository methods to include workspace filtering:

```typescript
// Example: Posts Repository
async getPostsByWorkspace(orgId: string, workspaceId: string) {
  return this.prisma.post.findMany({
    where: {
      organizationId: orgId,
      OR: [
        { workspaceId: workspaceId },
        { workspaceId: null }, // Legacy posts
      ],
      deletedAt: null,
    },
  });
}
```

## Required Changes by Service

### 1. PostsService ✅ (Example implemented)

- ✅ Filter posts by workspace
- ✅ Permission checking for create/edit/delete
- ✅ Workspace-aware tags and comments

### 2. MediaService

- [ ] Filter media by workspace
- [ ] Assign uploaded media to workspace
- [ ] Permission checking for media operations

### 3. IntegrationsService

- [ ] Filter integrations by workspace assignment
- [ ] Permission checking for integration management
- [ ] Workspace-aware integration operations

### 4. NotificationsService

- [ ] Workspace-scoped notifications
- [ ] Permission-based notification filtering

### 5. AnalyticsService

- [ ] Workspace-filtered analytics
- [ ] Permission checking for analytics access

## Implementation Checklist

### For Each Service:

1. **Permission Integration**

   - [ ] Inject `WorkspacePermissionService`
   - [ ] Add permission checks to methods
   - [ ] Handle workspace membership validation

2. **Data Filtering**

   - [ ] Filter by `workspaceId` in queries
   - [ ] Handle legacy data (null `workspaceId`)
   - [ ] Include workspace context in creation

3. **Controller Updates**

   - [ ] Add `workspaceId` query/body parameters
   - [ ] Update method signatures to include user context
   - [ ] Replace service calls with workspace-aware versions

4. **Repository Extensions**
   - [ ] Add workspace filtering to queries
   - [ ] Update create/update methods for workspace assignment
   - [ ] Add workspace-specific aggregation methods

## Common Patterns

### 1. Permission Checking Pattern

```typescript
// Check basic workspace membership
await this.permissionService.requireMembership(userId, workspaceId);

// Check specific permission
await this.permissionService.requirePermission(
  userId,
  workspaceId,
  WorkspacePermission.POST_CREATE
);

// Check multiple permissions (any one)
await this.permissionService.requireAnyPermission(userId, workspaceId, [
  WorkspacePermission.POST_EDIT,
  WorkspacePermission.POST_DELETE,
]);
```

### 2. Data Filtering Pattern

```typescript
// Filter existing data by workspace
return data.filter(
  (item) => item.workspaceId === workspaceId || !item.workspaceId
);

// Query with workspace filter
const items = await this.prisma.model.findMany({
  where: {
    organizationId: orgId,
    OR: [
      { workspaceId: workspaceId },
      { workspaceId: null }, // Legacy support
    ],
    deletedAt: null,
  },
});
```

### 3. Context Assignment Pattern

```typescript
// Add workspace context to new data
const dataWithWorkspace = {
  ...originalData,
  workspaceId: workspaceId,
};

return this.repository.create(dataWithWorkspace);
```

## Backward Compatibility

### Legacy Data Support

- All `workspaceId` fields are optional
- Queries include `workspaceId: null` for legacy data
- Default workspace migration handles existing data

### API Compatibility

- Existing endpoints continue to work
- New `workspaceId` parameters are optional
- Default to organization's default workspace when not specified

## Testing Strategy

### 1. Unit Tests

- Test permission checking logic
- Test data filtering
- Test workspace assignment

### 2. Integration Tests

- Test cross-workspace data isolation
- Test permission enforcement
- Test default workspace behavior

### 3. Migration Tests

- Test default workspace creation
- Test legacy data accessibility
- Test user permission assignment

## Rollout Plan

### Phase 1: Core Infrastructure ✅

- ✅ Database schema
- ✅ Core services
- ✅ Basic controllers

### Phase 2: Service Migration

- [ ] Posts service integration
- [ ] Media service integration
- [ ] Integrations service integration

### Phase 3: Advanced Features

- [ ] Bulk operations
- [ ] Advanced permissions
- [ ] Workspace analytics

### Phase 4: UI Integration

- [ ] Workspace switcher
- [ ] Member management UI
- [ ] Permission management UI

## Troubleshooting

### Common Issues

1. **Permission Denied Errors**

   - Verify user is workspace member
   - Check permission assignments
   - Validate workspace exists

2. **Data Not Appearing**

   - Check workspace filtering logic
   - Verify `workspaceId` assignment
   - Check for null workspace handling

3. **Legacy Data Issues**
   - Run default workspace migration
   - Verify OR conditions in queries
   - Check workspace assignment logic

### Debug Tools

```typescript
// Check user workspace membership
const role = await this.permissionService.getUserWorkspaceRole(
  userId,
  workspaceId
);
console.log('User role:', role);

// Check user permissions
const permissions = await this.permissionService.getUserWorkspacePermissions(
  userId,
  workspaceId
);
console.log('User permissions:', permissions);

// Verify workspace exists
const workspace = await this.workspaceService.getWorkspaceById(workspaceId);
console.log('Workspace:', workspace);
```
