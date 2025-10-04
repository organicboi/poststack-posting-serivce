# Workspace System API Guide

## Overview

This document provides comprehensive API documentation for the Postiz workspace system. It includes all endpoints, request/response formats, authentication requirements, and usage examples for frontend integration.

## Base URL

```
Base URL: https://your-domain.com/api
Workspace Routes: /workspaces
```

## Authentication

All workspace endpoints require authentication. Include the following headers with every request:

```http
Authorization: Bearer <your-jwt-token>
Content-Type: application/json
```

## Global Response Format

All API responses follow a consistent format:

### Success Response

```json
{
  "id": "workspace-id",
  "name": "Workspace Name",
  "description": "Workspace description",
  "isDefault": false,
  "organizationId": "org-id",
  "createdAt": "2025-10-03T00:00:00.000Z",
  "updatedAt": "2025-10-03T00:00:00.000Z"
}
```

### Error Response

```json
{
  "statusCode": 400,
  "message": "Error description",
  "error": "Bad Request"
}
```

## Workspace Management Endpoints

### 1. Create Workspace

**Endpoint:** `POST /workspaces`

**Description:** Creates a new workspace within the current organization.

**Request Headers:**

```http
Authorization: Bearer <jwt-token>
Content-Type: application/json
```

**Request Payload:**

```json
{
  "name": "Marketing Team Workspace",
  "description": "Workspace for marketing team social media accounts",
  "isDefault": false
}
```

**Request Body Schema:**

- `name` (string, required): Workspace name (3-100 characters)
- `description` (string, optional): Workspace description
- `isDefault` (boolean, optional): Whether this is the default workspace (defaults to false)

**Success Response (201):**

```json
{
  "id": "workspace-123",
  "name": "Marketing Team Workspace",
  "description": "Workspace for marketing team social media accounts",
  "isDefault": false,
  "organizationId": "org-456",
  "createdAt": "2025-10-03T10:30:00.000Z",
  "updatedAt": "2025-10-03T10:30:00.000Z",
  "memberCount": 1,
  "integrationCount": 0,
  "role": "OWNER"
}
```

**Error Responses:**

- `400`: Invalid request data
- `401`: Unauthorized
- `409`: Workspace name already exists in organization

### 2. Get User Workspaces

**Endpoint:** `GET /workspaces`

**Description:** Retrieves all workspaces accessible to the current user.

**Request Headers:**

```http
Authorization: Bearer <jwt-token>
```

**Query Parameters:**

- `organizationId` (string, optional): Filter workspaces by organization ID

**Example Request:**

```http
GET /workspaces?organizationId=org-456
```

**Success Response (200):**

```json
[
  {
    "id": "workspace-123",
    "name": "Marketing Team Workspace",
    "description": "Workspace for marketing team",
    "isDefault": false,
    "organizationId": "org-456",
    "createdAt": "2025-10-03T10:30:00.000Z",
    "updatedAt": "2025-10-03T10:30:00.000Z",
    "memberCount": 3,
    "integrationCount": 5,
    "role": "OWNER"
  },
  {
    "id": "workspace-789",
    "name": "Sales Team Workspace",
    "description": "Workspace for sales team",
    "isDefault": true,
    "organizationId": "org-456",
    "createdAt": "2025-10-01T08:00:00.000Z",
    "updatedAt": "2025-10-02T15:45:00.000Z",
    "memberCount": 2,
    "integrationCount": 3,
    "role": "ADMIN"
  }
]
```

### 3. Get Current Organization Workspaces

**Endpoint:** `GET /workspaces/current-org`

**Description:** Retrieves all workspaces for the current user's active organization.

**Request Headers:**

```http
Authorization: Bearer <jwt-token>
X-Organization-Id: <organization-id>
```

**Success Response (200):**

```json
[
  {
    "id": "workspace-123",
    "name": "Marketing Team Workspace",
    "description": "Workspace for marketing team",
    "isDefault": false,
    "organizationId": "org-456",
    "createdAt": "2025-10-03T10:30:00.000Z",
    "updatedAt": "2025-10-03T10:30:00.000Z",
    "memberCount": 3,
    "integrationCount": 5,
    "role": "OWNER"
  }
]
```

### 4. Get Default Workspace

**Endpoint:** `GET /workspaces/default`

**Description:** Retrieves the default workspace for the current organization.

**Request Headers:**

```http
Authorization: Bearer <jwt-token>
X-Organization-Id: <organization-id>
```

**Success Response (200):**

```json
{
  "id": "workspace-789",
  "name": "Default Workspace",
  "description": "Default workspace for organization",
  "isDefault": true,
  "organizationId": "org-456",
  "createdAt": "2025-10-01T08:00:00.000Z",
  "updatedAt": "2025-10-02T15:45:00.000Z",
  "memberCount": 10,
  "integrationCount": 15,
  "role": "MEMBER"
}
```

**Response when no default workspace exists:**

```json
null
```

### 5. Get Workspace by ID

**Endpoint:** `GET /workspaces/:id`

**Description:** Retrieves a specific workspace by its ID.

**Request Headers:**

```http
Authorization: Bearer <jwt-token>
```

**URL Parameters:**

- `id` (string, required): Workspace ID

**Example Request:**

```http
GET /workspaces/workspace-123
```

**Success Response (200):**

```json
{
  "id": "workspace-123",
  "name": "Marketing Team Workspace",
  "description": "Workspace for marketing team",
  "isDefault": false,
  "organizationId": "org-456",
  "createdAt": "2025-10-03T10:30:00.000Z",
  "updatedAt": "2025-10-03T10:30:00.000Z",
  "memberCount": 3,
  "integrationCount": 5,
  "role": "OWNER"
}
```

**Error Responses:**

- `404`: Workspace not found
- `403`: Access denied

### 6. Update Workspace

**Endpoint:** `PUT /workspaces/:id`

**Description:** Updates an existing workspace (requires ADMIN or OWNER role).

**Request Headers:**

```http
Authorization: Bearer <jwt-token>
Content-Type: application/json
```

**URL Parameters:**

- `id` (string, required): Workspace ID

**Request Payload:**

```json
{
  "name": "Updated Marketing Workspace",
  "description": "Updated description for marketing team",
  "isDefault": false
}
```

**Request Body Schema:**

- `name` (string, optional): New workspace name
- `description` (string, optional): New workspace description
- `isDefault` (boolean, optional): Whether this should be the default workspace

**Success Response (200):**

```json
{
  "id": "workspace-123",
  "name": "Updated Marketing Workspace",
  "description": "Updated description for marketing team",
  "isDefault": false,
  "organizationId": "org-456",
  "createdAt": "2025-10-03T10:30:00.000Z",
  "updatedAt": "2025-10-03T11:15:00.000Z",
  "memberCount": 3,
  "integrationCount": 5,
  "role": "OWNER"
}
```

### 7. Delete Workspace

**Endpoint:** `DELETE /workspaces/:id`

**Description:** Deletes a workspace (requires OWNER role, cannot delete default workspace).

**Request Headers:**

```http
Authorization: Bearer <jwt-token>
```

**URL Parameters:**

- `id` (string, required): Workspace ID

**Success Response (200):**

```json
{
  "message": "Workspace deleted successfully"
}
```

**Error Responses:**

- `403`: Insufficient permissions
- `400`: Cannot delete default workspace
- `404`: Workspace not found

## Member Management Endpoints

### 1. Invite Member to Workspace

**Endpoint:** `POST /workspaces/:id/members`

**Description:** Invites a user to join a workspace (requires ADMIN or OWNER role).

**Request Headers:**

```http
Authorization: Bearer <jwt-token>
Content-Type: application/json
```

**URL Parameters:**

- `id` (string, required): Workspace ID

**Request Payload:**

```json
{
  "email": "newuser@example.com",
  "role": "MEMBER",
  "permissions": ["READ_POSTS", "CREATE_POSTS"]
}
```

**Request Body Schema:**

- `email` (string, required): Email of user to invite
- `role` (string, required): Role to assign ("OWNER", "ADMIN", "MEMBER")
- `permissions` (array, optional): Specific permissions to grant

**Available Permissions:**

- `READ_POSTS`: View posts
- `CREATE_POSTS`: Create new posts
- `EDIT_POSTS`: Edit existing posts
- `DELETE_POSTS`: Delete posts
- `MANAGE_INTEGRATIONS`: Manage social media integrations
- `MANAGE_MEMBERS`: Manage workspace members

**Success Response (201):**

```json
{
  "id": "member-456",
  "userId": "user-789",
  "workspaceId": "workspace-123",
  "role": "MEMBER",
  "status": "PENDING",
  "permissions": ["READ_POSTS", "CREATE_POSTS"],
  "invitedAt": "2025-10-03T12:00:00.000Z",
  "user": {
    "id": "user-789",
    "email": "newuser@example.com",
    "name": "New User"
  }
}
```

### 2. Get Workspace Members

**Endpoint:** `GET /workspaces/:id/members`

**Description:** Retrieves all members of a workspace.

**Request Headers:**

```http
Authorization: Bearer <jwt-token>
```

**URL Parameters:**

- `id` (string, required): Workspace ID

**Success Response (200):**

```json
[
  {
    "id": "member-123",
    "userId": "user-456",
    "workspaceId": "workspace-123",
    "role": "OWNER",
    "status": "ACTIVE",
    "permissions": ["ALL"],
    "joinedAt": "2025-10-03T10:30:00.000Z",
    "user": {
      "id": "user-456",
      "email": "owner@example.com",
      "name": "Workspace Owner"
    }
  },
  {
    "id": "member-789",
    "userId": "user-101",
    "workspaceId": "workspace-123",
    "role": "MEMBER",
    "status": "ACTIVE",
    "permissions": ["READ_POSTS", "CREATE_POSTS"],
    "joinedAt": "2025-10-03T11:00:00.000Z",
    "user": {
      "id": "user-101",
      "email": "member@example.com",
      "name": "Team Member"
    }
  }
]
```

### 3. Update Workspace Member

**Endpoint:** `PUT /workspaces/:id/members/:userId`

**Description:** Updates a workspace member's role and permissions (requires ADMIN or OWNER role).

**Request Headers:**

```http
Authorization: Bearer <jwt-token>
Content-Type: application/json
```

**URL Parameters:**

- `id` (string, required): Workspace ID
- `userId` (string, required): User ID of the member

**Request Payload:**

```json
{
  "role": "ADMIN",
  "permissions": [
    "READ_POSTS",
    "CREATE_POSTS",
    "EDIT_POSTS",
    "MANAGE_INTEGRATIONS"
  ]
}
```

**Success Response (200):**

```json
{
  "id": "member-789",
  "userId": "user-101",
  "workspaceId": "workspace-123",
  "role": "ADMIN",
  "status": "ACTIVE",
  "permissions": [
    "READ_POSTS",
    "CREATE_POSTS",
    "EDIT_POSTS",
    "MANAGE_INTEGRATIONS"
  ],
  "joinedAt": "2025-10-03T11:00:00.000Z",
  "updatedAt": "2025-10-03T13:30:00.000Z",
  "user": {
    "id": "user-101",
    "email": "member@example.com",
    "name": "Team Member"
  }
}
```

### 4. Remove Member from Workspace

**Endpoint:** `DELETE /workspaces/:id/members/:userId`

**Description:** Removes a member from a workspace (requires ADMIN or OWNER role).

**Request Headers:**

```http
Authorization: Bearer <jwt-token>
```

**URL Parameters:**

- `id` (string, required): Workspace ID
- `userId` (string, required): User ID of the member to remove

**Success Response (200):**

```json
{
  "message": "Member removed successfully"
}
```

### 5. Accept Workspace Invitation

**Endpoint:** `POST /workspaces/:id/accept-invitation`

**Description:** Accepts a pending workspace invitation.

**Request Headers:**

```http
Authorization: Bearer <jwt-token>
```

**URL Parameters:**

- `id` (string, required): Workspace ID

**Success Response (200):**

```json
{
  "id": "member-789",
  "userId": "user-101",
  "workspaceId": "workspace-123",
  "role": "MEMBER",
  "status": "ACTIVE",
  "permissions": ["READ_POSTS", "CREATE_POSTS"],
  "joinedAt": "2025-10-03T14:00:00.000Z",
  "user": {
    "id": "user-101",
    "email": "member@example.com",
    "name": "Team Member"
  }
}
```

## Integration Management Endpoints

### 1. Assign Integration to Workspace

**Endpoint:** `POST /workspaces/:id/integrations`

**Description:** Assigns a social media integration to a workspace (requires MANAGE_INTEGRATIONS permission).

**Request Headers:**

```http
Authorization: Bearer <jwt-token>
Content-Type: application/json
```

**URL Parameters:**

- `id` (string, required): Workspace ID

**Request Payload:**

```json
{
  "integrationId": "integration-456"
}
```

**Success Response (201):**

```json
{
  "id": "workspace-integration-789",
  "workspaceId": "workspace-123",
  "integrationId": "integration-456",
  "assignedAt": "2025-10-03T15:00:00.000Z",
  "integration": {
    "id": "integration-456",
    "name": "Company Twitter",
    "provider": "twitter",
    "username": "@company",
    "picture": "https://example.com/avatar.jpg"
  }
}
```

### 2. Get Workspace Integrations

**Endpoint:** `GET /workspaces/:id/integrations`

**Description:** Retrieves all integrations assigned to a workspace.

**Request Headers:**

```http
Authorization: Bearer <jwt-token>
```

**URL Parameters:**

- `id` (string, required): Workspace ID

**Success Response (200):**

```json
[
  {
    "id": "workspace-integration-789",
    "workspaceId": "workspace-123",
    "integrationId": "integration-456",
    "assignedAt": "2025-10-03T15:00:00.000Z",
    "integration": {
      "id": "integration-456",
      "name": "Company Twitter",
      "provider": "twitter",
      "username": "@company",
      "picture": "https://example.com/avatar.jpg"
    }
  },
  {
    "id": "workspace-integration-101",
    "workspaceId": "workspace-123",
    "integrationId": "integration-202",
    "assignedAt": "2025-10-03T15:30:00.000Z",
    "integration": {
      "id": "integration-202",
      "name": "Company LinkedIn",
      "provider": "linkedin",
      "username": "company-page",
      "picture": "https://example.com/linkedin-avatar.jpg"
    }
  }
]
```

### 3. Get Available Integrations for Workspace

**Endpoint:** `GET /workspaces/:id/integrations/available`

**Description:** Retrieves integrations that can be assigned to the workspace (not already assigned).

**Request Headers:**

```http
Authorization: Bearer <jwt-token>
X-Organization-Id: <organization-id>
```

**URL Parameters:**

- `id` (string, required): Workspace ID

**Success Response (200):**

```json
[
  {
    "id": "integration-303",
    "name": "Company Facebook",
    "provider": "facebook",
    "username": "company-page",
    "picture": "https://example.com/facebook-avatar.jpg",
    "isAssigned": false
  },
  {
    "id": "integration-404",
    "name": "Company Instagram",
    "provider": "instagram",
    "username": "@company_official",
    "picture": "https://example.com/instagram-avatar.jpg",
    "isAssigned": false
  }
]
```

### 4. Remove Integration from Workspace

**Endpoint:** `DELETE /workspaces/:id/integrations/:integrationId`

**Description:** Removes an integration from a workspace (requires MANAGE_INTEGRATIONS permission).

**Request Headers:**

```http
Authorization: Bearer <jwt-token>
```

**URL Parameters:**

- `id` (string, required): Workspace ID
- `integrationId` (string, required): Integration ID to remove

**Success Response (200):**

```json
{
  "message": "Integration removed successfully"
}
```

### 5. Bulk Assign Integrations

**Endpoint:** `POST /workspaces/:id/integrations/bulk-assign`

**Description:** Assigns multiple integrations to a workspace at once.

**Request Headers:**

```http
Authorization: Bearer <jwt-token>
Content-Type: application/json
```

**URL Parameters:**

- `id` (string, required): Workspace ID

**Request Payload:**

```json
{
  "integrationIds": ["integration-303", "integration-404", "integration-505"]
}
```

**Success Response (201):**

```json
[
  {
    "id": "workspace-integration-301",
    "workspaceId": "workspace-123",
    "integrationId": "integration-303",
    "assignedAt": "2025-10-03T16:00:00.000Z",
    "integration": {
      "id": "integration-303",
      "name": "Company Facebook",
      "provider": "facebook",
      "username": "company-page",
      "picture": "https://example.com/facebook-avatar.jpg"
    }
  },
  {
    "id": "workspace-integration-401",
    "workspaceId": "workspace-123",
    "integrationId": "integration-404",
    "assignedAt": "2025-10-03T16:00:00.000Z",
    "integration": {
      "id": "integration-404",
      "name": "Company Instagram",
      "provider": "instagram",
      "username": "@company_official",
      "picture": "https://example.com/instagram-avatar.jpg"
    }
  }
]
```

## User Workspace Invitations

### Get User Pending Invitations

**Endpoint:** `GET /user/workspace-invitations`

**Description:** Retrieves all pending workspace invitations for the current user.

**Request Headers:**

```http
Authorization: Bearer <jwt-token>
```

**Success Response (200):**

```json
[
  {
    "id": "member-999",
    "userId": "user-current",
    "workspaceId": "workspace-555",
    "role": "MEMBER",
    "status": "PENDING",
    "permissions": ["READ_POSTS", "CREATE_POSTS"],
    "invitedAt": "2025-10-03T17:00:00.000Z",
    "workspace": {
      "id": "workspace-555",
      "name": "Design Team Workspace",
      "description": "Workspace for design team collaboration",
      "organization": {
        "id": "org-789",
        "name": "Design Agency"
      }
    }
  }
]
```

## Error Handling

### Common Error Responses

**400 Bad Request:**

```json
{
  "statusCode": 400,
  "message": "Validation failed",
  "error": "Bad Request",
  "details": [
    {
      "field": "name",
      "message": "Name must be between 3 and 100 characters"
    }
  ]
}
```

**401 Unauthorized:**

```json
{
  "statusCode": 401,
  "message": "Unauthorized",
  "error": "Unauthorized"
}
```

**403 Forbidden:**

```json
{
  "statusCode": 403,
  "message": "Insufficient permissions to perform this action",
  "error": "Forbidden"
}
```

**404 Not Found:**

```json
{
  "statusCode": 404,
  "message": "Workspace not found",
  "error": "Not Found"
}
```

**409 Conflict:**

```json
{
  "statusCode": 409,
  "message": "Workspace name already exists in organization",
  "error": "Conflict"
}
```

## Frontend Integration Examples

### React/TypeScript Example

```typescript
// Types
interface Workspace {
  id: string;
  name: string;
  description?: string;
  isDefault: boolean;
  organizationId: string;
  createdAt: string;
  updatedAt: string;
  memberCount: number;
  integrationCount: number;
  role: 'OWNER' | 'ADMIN' | 'MEMBER';
}

interface CreateWorkspaceRequest {
  name: string;
  description?: string;
  isDefault?: boolean;
}

// API Service
class WorkspaceService {
  private baseUrl = '/api/workspaces';

  async createWorkspace(data: CreateWorkspaceRequest): Promise<Workspace> {
    const response = await fetch(this.baseUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.getToken()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error('Failed to create workspace');
    }

    return response.json();
  }

  async getUserWorkspaces(organizationId?: string): Promise<Workspace[]> {
    const url = organizationId
      ? `${this.baseUrl}?organizationId=${organizationId}`
      : this.baseUrl;

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${this.getToken()}`,
      },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch workspaces');
    }

    return response.json();
  }

  private getToken(): string {
    return localStorage.getItem('authToken') || '';
  }
}

// React Hook
const useWorkspaces = () => {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const service = new WorkspaceService();

  const fetchWorkspaces = async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await service.getUserWorkspaces();
      setWorkspaces(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const createWorkspace = async (data: CreateWorkspaceRequest) => {
    try {
      const newWorkspace = await service.createWorkspace(data);
      setWorkspaces((prev) => [...prev, newWorkspace]);
      return newWorkspace;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to create workspace'
      );
      throw err;
    }
  };

  useEffect(() => {
    fetchWorkspaces();
  }, []);

  return {
    workspaces,
    loading,
    error,
    fetchWorkspaces,
    createWorkspace,
  };
};
```

### JavaScript/Fetch Example

```javascript
// Create workspace
const createWorkspace = async (workspaceData) => {
  try {
    const response = await fetch('/api/workspaces', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${localStorage.getItem('authToken')}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(workspaceData),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to create workspace');
    }

    const workspace = await response.json();
    console.log('Workspace created:', workspace);
    return workspace;
  } catch (error) {
    console.error('Error creating workspace:', error);
    throw error;
  }
};

// Invite member to workspace
const inviteMember = async (workspaceId, memberData) => {
  try {
    const response = await fetch(`/api/workspaces/${workspaceId}/members`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${localStorage.getItem('authToken')}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(memberData),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to invite member');
    }

    const member = await response.json();
    console.log('Member invited:', member);
    return member;
  } catch (error) {
    console.error('Error inviting member:', error);
    throw error;
  }
};

// Assign integration to workspace
const assignIntegration = async (workspaceId, integrationId) => {
  try {
    const response = await fetch(
      `/api/workspaces/${workspaceId}/integrations`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('authToken')}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ integrationId }),
      }
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to assign integration');
    }

    const workspaceIntegration = await response.json();
    console.log('Integration assigned:', workspaceIntegration);
    return workspaceIntegration;
  } catch (error) {
    console.error('Error assigning integration:', error);
    throw error;
  }
};
```

## Rate Limiting

All API endpoints are subject to rate limiting:

- **General endpoints**: 100 requests per minute per user
- **Bulk operations**: 10 requests per minute per user
- **Invitation endpoints**: 20 requests per minute per user

Rate limit headers are included in responses:

```http
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1696348800
```

## Pagination

For endpoints that return large datasets, pagination is implemented:

**Request:**

```http
GET /workspaces?page=2&limit=20
```

**Response:**

```json
{
  "data": [...],
  "pagination": {
    "page": 2,
    "limit": 20,
    "total": 150,
    "totalPages": 8,
    "hasNext": true,
    "hasPrev": true
  }
}
```

## WebSocket Events

Real-time updates for workspace changes:

```javascript
// Connect to workspace updates
const socket = io('/workspaces', {
  auth: {
    token: localStorage.getItem('authToken'),
  },
});

// Listen for workspace events
socket.on('workspace:created', (workspace) => {
  console.log('New workspace created:', workspace);
});

socket.on('workspace:updated', (workspace) => {
  console.log('Workspace updated:', workspace);
});

socket.on('workspace:member_added', (member) => {
  console.log('New member added:', member);
});

socket.on('workspace:integration_assigned', (integration) => {
  console.log('Integration assigned:', integration);
});
```

## Best Practices

### 1. Error Handling

- Always handle API errors gracefully
- Display user-friendly error messages
- Implement retry logic for transient errors

### 2. Loading States

- Show loading indicators during API calls
- Disable buttons/forms during submission
- Provide progress feedback for bulk operations

### 3. Caching

- Cache workspace data to reduce API calls
- Invalidate cache on mutations
- Use optimistic updates for better UX

### 4. Security

- Never store JWT tokens in localStorage in production
- Use httpOnly cookies for token storage
- Validate user permissions on the frontend
- Always verify permissions on the backend

### 5. Performance

- Use pagination for large datasets
- Implement infinite scrolling for better UX
- Debounce search inputs
- Use WebSocket for real-time updates

This comprehensive API guide provides all the necessary information for frontend developers to integrate with the Postiz workspace system effectively.
