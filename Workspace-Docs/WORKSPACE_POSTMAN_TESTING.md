# Workspace API Testing & Frontend Implementation Guide

## Prerequisites

1. **Authentication Required**: All workspace endpoints require authentication
2. **Base URL**: `http://localhost:3000` (or your backend URL)
3. **Headers Required**:
   ```
   Content-Type: application/json
   Authorization: Bearer <your_token>
   ```

---

## Frontend Implementation Guide (Next.js)

### Initial Setup: Getting Required Data

Your frontend has access to the `/user/self` endpoint which provides limited user information:

**Response from `/user/self`**:
```json
{
  "id": "user_123",
  "email": "user@example.com",
  "name": "John Doe",
  "orgId": "org_456",  // ← Use this for workspace operations
  "totalChannels": 10,
  "tier": "PRO",
  "role": "ADMIN",
  "isLifetime": false,
  "admin": false,
  "impersonate": false,
  "isTrailing": false,
  "allowTrial": true,
  "publicApi": "your_api_key"
}
```

### Frontend Implementation Steps

#### Step 1: Fetch User Data on App Load

Your existing frontend already calls `/user/self` (seen in `layout.settings.tsx`). Use this to get the `orgId`.

```typescript
// Example from your existing code
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import useSWR from 'swr';

const fetch = useFetch();
const load = async (path: string) => {
  return await (await fetch(path)).json();
};

const { data: user } = useSWR('/user/self', load);
// user.orgId is available for workspace operations
```

#### Step 2: Create Workspace API Helper

Create a new file: `apps/frontend/src/helpers/workspace.api.ts`

```typescript
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';

export const useWorkspaceApi = () => {
  const fetch = useFetch();

  return {
    // Get all workspaces for current organization
    getWorkspaces: async () => {
      const response = await fetch('/workspaces/current-org');
      return response.json();
    },

    // Get default workspace
    getDefaultWorkspace: async () => {
      const response = await fetch('/workspaces/default');
      return response.json();
    },

    // Get specific workspace by ID
    getWorkspaceById: async (workspaceId: string) => {
      const response = await fetch(`/workspaces/${workspaceId}`);
      return response.json();
    },

    // Create new workspace
    createWorkspace: async (data: {
      name: string;
      description?: string;
      organizationId: string;
      isDefault?: boolean;
    }) => {
      const response = await fetch('/workspaces', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      return response.json();
    },

    // Update workspace
    updateWorkspace: async (workspaceId: string, data: {
      name?: string;
      description?: string;
    }) => {
      const response = await fetch(`/workspaces/${workspaceId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      return response.json();
    },

    // Delete workspace
    deleteWorkspace: async (workspaceId: string) => {
      const response = await fetch(`/workspaces/${workspaceId}`, {
        method: 'DELETE',
      });
      return response.json();
    },

    // Get workspace members
    getWorkspaceMembers: async (workspaceId: string) => {
      const response = await fetch(`/workspaces/${workspaceId}/members`);
      return response.json();
    },

    // Invite member to workspace
    inviteMember: async (workspaceId: string, data: {
      email: string;
      role: 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER';
      permissions?: string[];
    }) => {
      const response = await fetch(`/workspaces/${workspaceId}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      return response.json();
    },

    // Accept workspace invitation
    acceptInvitation: async (workspaceId: string) => {
      const response = await fetch(`/workspaces/${workspaceId}/accept-invitation`, {
        method: 'POST',
      });
      return response.json();
    },

    // Get workspace integrations
    getWorkspaceIntegrations: async (workspaceId: string) => {
      const response = await fetch(`/workspaces/${workspaceId}/integrations`);
      return response.json();
    },

    // Assign integration to workspace
    assignIntegration: async (workspaceId: string, integrationId: string) => {
      const response = await fetch(`/workspaces/${workspaceId}/integrations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ integrationId }),
      });
      return response.json();
    },
  };
};
```

#### Step 3: Create Workspace Page Component

Create: `apps/frontend/src/app/(app)/(site)/workspaces/page.tsx`

```typescript
'use client';

import { useCallback, useState } from 'react';
import useSWR from 'swr';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useUser } from '@gitroom/frontend/components/layout/user.context';

export default function WorkspacesPage() {
  const fetch = useFetch();
  const user = useUser();
  const [selectedWorkspace, setSelectedWorkspace] = useState(null);

  // Fetch workspaces for current organization
  const { data: workspaces, mutate } = useSWR(
    '/workspaces/current-org',
    async (url) => {
      const response = await fetch(url);
      return response.json();
    }
  );

  const createWorkspace = async (name: string, description: string) => {
    const response = await fetch('/workspaces', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        description,
        organizationId: user.orgId, // From /user/self
        isDefault: false,
      }),
    });

    if (response.ok) {
      mutate(); // Refresh workspace list
    }
  };

  const deleteWorkspace = async (workspaceId: string) => {
    const response = await fetch(`/workspaces/${workspaceId}`, {
      method: 'DELETE',
    });

    if (response.ok) {
      mutate(); // Refresh workspace list
    }
  };

  return (
    <div className="container mx-auto p-6">
      <h1 className="text-2xl font-bold mb-4">Workspaces</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {workspaces?.map((workspace) => (
          <div key={workspace.id} className="border rounded-lg p-4">
            <h2 className="text-xl font-semibold">{workspace.name}</h2>
            <p className="text-gray-600">{workspace.description}</p>
            <div className="mt-2">
              <span className="text-sm">Role: {workspace.userRole}</span>
              <span className="ml-4 text-sm">Members: {workspace.memberCount}</span>
            </div>
            {!workspace.isDefault && (
              <button
                onClick={() => deleteWorkspace(workspace.id)}
                className="mt-2 text-red-500"
              >
                Delete
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
```

#### Step 4: Workspace Selector Component

Create: `apps/frontend/src/components/workspace/workspace.selector.tsx`

```typescript
'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';

export const WorkspaceSelector = ({ onSelect }: { onSelect: (workspaceId: string) => void }) => {
  const fetch = useFetch();
  const [selectedId, setSelectedId] = useState<string>('');

  const { data: workspaces } = useSWR(
    '/workspaces/current-org',
    async (url) => {
      const response = await fetch(url);
      return response.json();
    }
  );

  const handleChange = (workspaceId: string) => {
    setSelectedId(workspaceId);
    onSelect(workspaceId);
  };

  return (
    <select
      value={selectedId}
      onChange={(e) => handleChange(e.target.value)}
      className="border rounded px-4 py-2"
    >
      <option value="">Select Workspace</option>
      {workspaces?.map((workspace) => (
        <option key={workspace.id} value={workspace.id}>
          {workspace.name} {workspace.isDefault ? '(Default)' : ''}
        </option>
      ))}
    </select>
  );
};
```

#### Step 5: Integration with Existing Features

When creating posts or managing integrations, pass the `workspaceId`:

```typescript
// Example: When creating a post
const createPost = async (postData, workspaceId) => {
  const response = await fetch('/posts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...postData,
      workspaceId, // Add workspace context
    }),
  });
  return response.json();
};
```

### Key Points for Frontend Implementation

1. **Getting Organization ID**: Always available from `/user/self` as `user.orgId`
2. **Authentication**: Already handled by `useFetch()` hook (uses cookies/headers automatically)
3. **Recommended Route**: Use `/workspaces/current-org` instead of `/workspaces` for better UX
4. **Default Workspace**: Every organization has a default workspace (fetch with `/workspaces/default`)
5. **Permissions**: `userRole` and `userPermissions` are included in workspace responses
6. **Error Handling**: Handle 403 (Forbidden) and 404 (Not Found) appropriately

### Folder Structure

```
apps/frontend/src/
├── app/(app)/(site)/
│   └── workspaces/
│       ├── page.tsx                    # Main workspaces list page
│       ├── [id]/
│       │   ├── page.tsx                # Workspace details page
│       │   ├── members/page.tsx        # Workspace members management
│       │   └── integrations/page.tsx   # Workspace integrations
├── components/
│   └── workspace/
│       ├── workspace.selector.tsx      # Dropdown selector component
│       ├── workspace.card.tsx          # Individual workspace card
│       ├── create.workspace.modal.tsx  # Modal for creating workspace
│       └── workspace.settings.tsx      # Workspace settings component
└── helpers/
    └── workspace.api.ts                # API helper functions
```

---

## Step-by-Step Testing Guide

### Step 1: Authentication

First, you need to authenticate and get a token.

**Login Request:**
```
POST {{baseUrl}}/auth/login
```

**Body (JSON):**
```json
{
  "email": "your_email@example.com",
  "password": "your_password"
}
```

**Response:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": { ... }
}
```

**Save the token** - You'll use it in all subsequent requests.

---

## Workspace Endpoints Testing

### 1. GET /workspaces - Get User Workspaces

**Purpose**: Get all workspaces for the authenticated user

**Method**: `GET`
**URL**: `{{baseUrl}}/workspaces`

**Headers**:
```
Authorization: Bearer <your_token>
Content-Type: application/json
```

**Query Parameters** (Optional):
- `organizationId` - Filter by specific organization

**Example Requests**:

**Option A: Get all workspaces across all organizations**
```
GET http://localhost:3000/workspaces
```

**Option B: Get workspaces for specific organization**
```
GET http://localhost:3000/workspaces?organizationId=org_123456
```

**Expected Response** (200 OK):
```json
[
  {
    "id": "ws_123",
    "name": "Marketing Team",
    "description": "Workspace for marketing team",
    "organizationId": "org_123",
    "isDefault": false,
    "createdAt": "2025-01-15T10:30:00.000Z",
    "updatedAt": "2025-01-15T10:30:00.000Z",
    "deletedAt": null,
    "memberCount": 5,
    "integrationCount": 3,
    "userRole": "OWNER",
    "userPermissions": ["WORKSPACE_SETTINGS", "MANAGE_MEMBERS", ...]
  }
]
```

---

### 2. GET /workspaces/current-org - Get Workspaces for Current Organization

**Purpose**: Get workspaces for the organization in the current context (RECOMMENDED)

**Method**: `GET`
**URL**: `{{baseUrl}}/workspaces/current-org`

**Headers**:
```
Authorization: Bearer <your_token>
Content-Type: application/json
```

**Expected Response** (200 OK):
```json
[
  {
    "id": "ws_123",
    "name": "Default Workspace",
    "description": "Default workspace for your organization",
    "organizationId": "org_456",
    "isDefault": true,
    "memberCount": 10,
    "integrationCount": 5,
    "userRole": "OWNER",
    "userPermissions": [...]
  }
]
```

---

### 3. GET /workspaces/default - Get Default Workspace

**Purpose**: Get the default workspace for the current organization

**Method**: `GET`
**URL**: `{{baseUrl}}/workspaces/default`

**Headers**:
```
Authorization: Bearer <your_token>
Content-Type: application/json
```

**Expected Response** (200 OK):
```json
{
  "id": "ws_default_123",
  "name": "Company Name Workspace",
  "description": "Default workspace for your organization",
  "organizationId": "org_456",
  "isDefault": true,
  "memberCount": 8,
  "integrationCount": 2
}
```

---

### 4. GET /workspaces/:id - Get Workspace by ID

**Purpose**: Get a specific workspace by its ID

**Method**: `GET`
**URL**: `{{baseUrl}}/workspaces/:id`

**Headers**:
```
Authorization: Bearer <your_token>
Content-Type: application/json
```

**Example**:
```
GET http://localhost:3000/workspaces/ws_123456
```

**Expected Response** (200 OK):
```json
{
  "id": "ws_123456",
  "name": "Sales Team",
  "description": "Workspace for sales activities",
  "organizationId": "org_789",
  "isDefault": false,
  "memberCount": 15,
  "integrationCount": 7,
  "userRole": "ADMIN",
  "userPermissions": [...]
}
```

---

### 5. POST /workspaces - Create New Workspace

**Purpose**: Create a new workspace

**Method**: `POST`
**URL**: `{{baseUrl}}/workspaces`

**Headers**:
```
Authorization: Bearer <your_token>
Content-Type: application/json
```

**Body (JSON)**:
```json
{
  "name": "New Project Workspace",
  "description": "Workspace for Q1 2025 project",
  "organizationId": "org_123456",
  "isDefault": false
}
```

**Expected Response** (201 Created):
```json
{
  "id": "ws_new_789",
  "name": "New Project Workspace",
  "description": "Workspace for Q1 2025 project",
  "organizationId": "org_123456",
  "isDefault": false,
  "createdAt": "2025-01-20T14:20:00.000Z",
  "memberCount": 1,
  "integrationCount": 0,
  "userRole": "OWNER"
}
```

---

### 6. PUT /workspaces/:id - Update Workspace

**Purpose**: Update workspace details

**Method**: `PUT`
**URL**: `{{baseUrl}}/workspaces/:id`

**Headers**:
```
Authorization: Bearer <your_token>
Content-Type: application/json
```

**Body (JSON)**:
```json
{
  "name": "Updated Workspace Name",
  "description": "Updated description"
}
```

**Example**:
```
PUT http://localhost:3000/workspaces/ws_123456
```

**Expected Response** (200 OK):
```json
{
  "id": "ws_123456",
  "name": "Updated Workspace Name",
  "description": "Updated description",
  "organizationId": "org_123",
  "isDefault": false,
  "updatedAt": "2025-01-20T15:00:00.000Z",
  "memberCount": 5,
  "integrationCount": 3
}
```

---

### 7. DELETE /workspaces/:id - Delete Workspace

**Purpose**: Delete a workspace (soft delete)

**Method**: `DELETE`
**URL**: `{{baseUrl}}/workspaces/:id`

**Headers**:
```
Authorization: Bearer <your_token>
```

**Example**:
```
DELETE http://localhost:3000/workspaces/ws_123456
```

**Expected Response** (200 OK):
```json
{
  "message": "Workspace deleted successfully"
}
```

**Note**: Cannot delete default workspaces

---

## Member Management Endpoints

### 8. GET /workspaces/:id/members - Get Workspace Members

**Method**: `GET`
**URL**: `{{baseUrl}}/workspaces/:id/members`

**Example**:
```
GET http://localhost:3000/workspaces/ws_123/members
```

**Expected Response**:
```json
[
  {
    "id": "member_1",
    "userId": "user_123",
    "workspaceId": "ws_123",
    "role": "OWNER",
    "permissions": [...],
    "joinedAt": "2025-01-10T10:00:00.000Z",
    "user": {
      "id": "user_123",
      "email": "user@example.com",
      "name": "John Doe"
    }
  }
]
```

---

### 9. POST /workspaces/:id/members - Invite Member

**Method**: `POST`
**URL**: `{{baseUrl}}/workspaces/:id/members`

**Body**:
```json
{
  "email": "newmember@example.com",
  "role": "MEMBER",
  "permissions": ["VIEW_POSTS", "CREATE_POSTS"]
}
```

**Expected Response** (201):
```json
{
  "id": "member_new",
  "userId": "user_456",
  "workspaceId": "ws_123",
  "role": "MEMBER",
  "invitedAt": "2025-01-20T16:00:00.000Z"
}
```

---

### 10. POST /workspaces/:id/accept-invitation - Accept Invitation

**Method**: `POST`
**URL**: `{{baseUrl}}/workspaces/:id/accept-invitation`

**Example**:
```
POST http://localhost:3000/workspaces/ws_123/accept-invitation
```

**Expected Response**:
```json
{
  "id": "member_123",
  "userId": "user_current",
  "workspaceId": "ws_123",
  "role": "MEMBER",
  "joinedAt": "2025-01-20T16:30:00.000Z"
}
```

---

## Integration Management Endpoints

### 11. GET /workspaces/:id/integrations - Get Workspace Integrations

**Method**: `GET`
**URL**: `{{baseUrl}}/workspaces/:id/integrations`

**Example**:
```
GET http://localhost:3000/workspaces/ws_123/integrations
```

**Expected Response**:
```json
[
  {
    "id": "int_1",
    "workspaceId": "ws_123",
    "integrationId": "twitter_123",
    "assignedAt": "2025-01-15T10:00:00.000Z",
    "integration": {
      "id": "twitter_123",
      "type": "twitter",
      "name": "@company"
    }
  }
]
```

---

### 12. POST /workspaces/:id/integrations - Assign Integration

**Method**: `POST`
**URL**: `{{baseUrl}}/workspaces/:id/integrations`

**Body**:
```json
{
  "integrationId": "twitter_456"
}
```

**Expected Response** (201):
```json
{
  "id": "int_new",
  "workspaceId": "ws_123",
  "integrationId": "twitter_456",
  "assignedAt": "2025-01-20T17:00:00.000Z"
}
```

---

## Common Error Responses

### 401 Unauthorized
```json
{
  "statusCode": 401,
  "message": "Unauthorized"
}
```
**Solution**: Check if your token is valid and included in headers

### 403 Forbidden
```json
{
  "statusCode": 403,
  "message": "You do not have permission to access this workspace"
}
```
**Solution**: User doesn't have access to this workspace

### 404 Not Found
```json
{
  "statusCode": 404,
  "message": "Workspace not found"
}
```
**Solution**: Workspace ID doesn't exist or was deleted

---

## Postman Environment Variables Setup

Create these variables in Postman:

```
baseUrl: http://localhost:3000
token: <your_auth_token>
organizationId: <your_org_id>
workspaceId: <test_workspace_id>
```

**Usage in requests**:
- URL: `{{baseUrl}}/workspaces`
- Headers: `Authorization: Bearer {{token}}`

---

## Testing Workflow

1. **Login** → Get token
2. **GET /workspaces/current-org** → See your workspaces
3. **POST /workspaces** → Create a test workspace
4. **GET /workspaces/:id** → Get the workspace you created
5. **PUT /workspaces/:id** → Update workspace details
6. **GET /workspaces/:id/members** → See members
7. **DELETE /workspaces/:id** → Delete the test workspace

---

## Tips for Testing

1. **Use Postman Collections**: Save all these requests in a collection
2. **Use Variables**: Store `workspaceId`, `organizationId` as collection variables
3. **Test Scripts**: Add tests to validate responses
4. **Environment Setup**: Create separate environments for dev/staging/prod

### Example Postman Test Script

```javascript
// Test for successful response
pm.test("Status code is 200", function () {
    pm.response.to.have.status(200);
});

// Test response structure
pm.test("Response has workspace data", function () {
    var jsonData = pm.response.json();
    pm.expect(jsonData).to.have.property('id');
    pm.expect(jsonData).to.have.property('name');
    pm.expect(jsonData).to.have.property('memberCount');
});

// Save workspace ID for next requests
pm.environment.set("workspaceId", pm.response.json().id);
```
