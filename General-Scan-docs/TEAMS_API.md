# Teams API Documentation

This document outlines the API endpoints for managing team members within your organization in Postiz. Teams functionality allows you to invite, manage, and remove team members from your organization, with different roles and permissions.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Authentication](#authentication)
3. [Role Overview](#role-overview)
4. [API Endpoints](#api-endpoints)
   - [Get Team Members](#get-team-members)
   - [Invite Team Member](#invite-team-member)
   - [Delete Team Member](#delete-team-member)
   - [Update Integration Access](#update-integration-access)
5. [Role-Based Permissions](#role-based-permissions)
6. [Integration Access Restrictions](#integration-access-restrictions)
7. [Frontend Implementation Guide](#frontend-implementation-guide)
8. [Error Handling](#error-handling)
9. [Subscription Requirements](#subscription-requirements)

## Prerequisites

- The team members feature is only available on the following subscription tiers:

  - TEAM
  - PRO
  - ULTIMATE

- Users on the FREE or STANDARD plans will not be able to access team management features.

## Authentication

All API requests must include the user's authentication token in the header:

```
Authorization: Bearer {token}
```

## Role Overview

The system supports three user roles with increasing privileges:

1. **USER** (Level 0): Basic team member with limited access
2. **ADMIN** (Level 1): Organization administrator with extended permissions
3. **SUPERADMIN** (Level 2): Organization owner with full control

Only ADMIN and SUPERADMIN roles can manage team members. When inviting new members, you can assign either USER or ADMIN roles (SUPERADMIN is not assignable through the API).

## API Endpoints

### Get Team Members

Retrieves a list of all team members in the organization.

**Endpoint:** `GET /settings/team`

**Request Headers:**

- `Authorization: Bearer {token}`

**Response:**

```json
{
  "users": [
    {
      "id": "user-org-id-1",
      "role": "SUPERADMIN",
      "user": {
        "id": "user-id-1",
        "email": "owner@example.com"
      },
      "integrationAccess": []
    },
    {
      "id": "user-org-id-2",
      "role": "ADMIN",
      "user": {
        "id": "user-id-2",
        "email": "admin@example.com"
      },
      "integrationAccess": []
    },
    {
      "id": "user-org-id-3",
      "role": "USER",
      "user": {
        "id": "user-id-3",
        "email": "user@example.com"
      },
      "integrationAccess": [
        {
          "id": "integration-id-1",
          "name": "Instagram Business",
          "picture": "/path/to/instagram.png",
          "providerIdentifier": "instagram"
        },
        {
          "id": "integration-id-2",
          "name": "Facebook Page",
          "picture": "/path/to/facebook.png",
          "providerIdentifier": "facebook"
        }
      ]
    }
  ]
}
```

### Invite Team Member

Invites a new team member to the organization by email or generates an invitation link.

**Endpoint:** `POST /settings/team`

**Request Headers:**

- `Authorization: Bearer {token}`
- `Content-Type: application/json`

**Request Body:**

```json
{
  "email": "new-member@example.com",
  "role": "USER",
  "sendEmail": true,
  "integrationAccess": ["integration-id-1", "integration-id-2"]
}
```

| Parameter         | Type     | Description                                                                     |
| ----------------- | -------- | ------------------------------------------------------------------------------- |
| email             | string   | Email address of the user to invite (required if sendEmail is true)             |
| role              | string   | Role to assign to the new user. Must be either "USER" or "ADMIN"                |
| sendEmail         | boolean  | Whether to send an invitation email (true) or generate a shareable link (false) |
| integrationAccess | string[] | Optional. Array of integration IDs the user will have access to                 |

**Notes on integrationAccess:**

- For SUPERADMIN role: Access to all integrations is granted automatically (parameter ignored)
- For ADMIN role: Access to all integrations is granted by default if parameter is omitted
- For USER role: No integration access by default if parameter is omitted

**Response (when sendEmail is true):**

```json
{
  "url": "https://postiz.com/?org=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

The URL is returned in both cases (email sent or not), but when `sendEmail` is true, the system will automatically send an invitation email to the specified address. The invitation link is valid for 1 hour.

### Delete Team Member

Removes a team member from the organization.

**Endpoint:** `DELETE /settings/team/{userId}`

**Request Headers:**

- `Authorization: Bearer {token}`

**URL Parameters:**

- `userId`: The ID of the user to remove from the organization

**Response:**

- `200 OK` if successful (empty response body)
- `400 Bad Request` if the user is not part of the organization
- `403 Forbidden` if the current user doesn't have permission to delete the specified team member

### Update Integration Access

Updates the integration access permissions for a team member.

**Endpoint:** `PUT /settings/team/{userOrgId}/integrations`

**Request Headers:**

- `Authorization: Bearer {token}`
- `Content-Type: application/json`

**URL Parameters:**

- `userOrgId`: The ID of the user organization record to update

**Request Body:**

```json
{
  "integrationAccess": [
    "integration-id-1",
    "integration-id-2",
    "integration-id-3"
  ]
}
```

| Parameter         | Type     | Description                                           |
| ----------------- | -------- | ----------------------------------------------------- |
| integrationAccess | string[] | Array of integration IDs the user will have access to |

**Response:**

```json
{
  "success": true
}
```

**Notes:**

- Only users with SUPERADMIN role can modify ADMIN access permissions
- Only users with ADMIN or SUPERADMIN roles can modify USER access permissions
- To grant access to all integrations for an ADMIN, send an empty array

## Role-Based Permissions

Users can perform different actions based on their role:

| Action                    | USER | ADMIN | SUPERADMIN |
| ------------------------- | ---- | ----- | ---------- |
| View team members         | ✓    | ✓     | ✓          |
| Invite team members       | ✗    | ✓     | ✓          |
| Remove USER role members  | ✗    | ✓     | ✓          |
| Remove ADMIN role members | ✗    | ✗     | ✓          |
| Remove SUPERADMIN members | ✗    | ✗     | ✗          |
| Access admin settings     | ✗    | ✓     | ✓          |

Note: A user can only remove team members with a lower role level than their own.

## Integration Access Restrictions

Integration access restrictions allow you to control which team members can access specific social media integrations within your organization. This feature is useful for agencies that want to limit which clients or accounts a team member can manage.

### Access Control Rules

1. **SUPERADMIN**

   - Has access to all integrations by default
   - Cannot have integration access restricted

2. **ADMIN**

   - Has access to all integrations by default
   - Can have integration access restricted by a SUPERADMIN
   - Can restrict access for USER role team members

3. **USER**
   - Has no integration access by default
   - Must be explicitly granted access to specific integrations
   - Cannot modify integration access for any team members

### Managing Integration Access

Integration access can be set:

- When inviting a new team member (via the `integrationAccess` parameter)
- By updating an existing team member's access (via the `/settings/team/{userOrgId}/integrations` endpoint)

When a user with restricted integration access logs in:

- They will only see the integrations they have access to
- They cannot view, post to, or manage integrations they don't have access to
- All other functionality remains available according to their role permissions

## Frontend Implementation Guide

### 1. Team Members List Component

Create a component to display and manage team members:

```tsx
// Example React component
const TeamsComponent = () => {
  const fetch = useFetch();
  const user = useUser();
  const [teamMembers, setTeamMembers] = useState([]);

  // Current user's role level (for permission checks)
  const myLevel = user?.role === 'USER' ? 0 : user?.role === 'ADMIN' ? 1 : 2;

  // Helper to get role level
  const getLevel = (role) => (role === 'USER' ? 0 : role === 'ADMIN' ? 1 : 2);

  useEffect(() => {
    async function loadTeamMembers() {
      try {
        const response = await fetch('/settings/team');
        const data = await response.json();
        setTeamMembers(data.users || []);
      } catch (error) {
        console.error('Failed to load team members:', error);
      }
    }

    loadTeamMembers();
  }, []);

  const removeMember = async (userId) => {
    try {
      await fetch(`/settings/team/${userId}`, {
        method: 'DELETE',
      });
      // Refresh the list after deletion
      const response = await fetch('/settings/team');
      const data = await response.json();
      setTeamMembers(data.users || []);
    } catch (error) {
      console.error('Failed to remove team member:', error);
    }
  };

  return (
    <div>
      <h2>Team Members</h2>
      <p>Invite your assistant or team member to manage your account</p>

      {/* Only show invite button for ADMIN or SUPERADMIN */}
      {myLevel >= 1 && (
        <button onClick={openInviteModal}>Invite Team Member</button>
      )}

      <ul>
        {teamMembers.map((member) => (
          <li key={member.user.id}>
            <span>{member.user.email}</span>
            <span>Role: {member.role}</span>

            {/* Only show remove button if current user has permission */}
            {myLevel > getLevel(member.role) && (
              <button onClick={() => removeMember(member.user.id)}>
                Remove
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
};
```

### 2. Invite Member Modal

Create a modal for inviting new team members:

```tsx
// Example React component for invitation form
const InviteForm = ({ onClose }) => {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('USER');
  const [sendEmail, setSendEmail] = useState(true);
  const [inviteUrl, setInviteUrl] = useState('');
  const fetch = useFetch();

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const response = await fetch('/settings/team', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          role,
          sendEmail,
        }),
      });

      const data = await response.json();

      if (sendEmail) {
        // Show success message that email was sent
        showNotification('Invitation sent successfully!');
        onClose();
      } else {
        // Show the generated link for manual sharing
        setInviteUrl(data.url);
      }
    } catch (error) {
      console.error('Failed to send invitation:', error);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {sendEmail && (
        <div>
          <label>Email:</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required={sendEmail}
          />
        </div>
      )}

      <div>
        <label>Role:</label>
        <select value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="USER">User</option>
          <option value="ADMIN">Admin</option>
        </select>
      </div>

      <div>
        <label>
          <input
            type="checkbox"
            checked={sendEmail}
            onChange={(e) => setSendEmail(e.target.checked)}
          />
          Send invitation via email?
        </label>
      </div>

      <button type="submit">
        {sendEmail ? 'Send Invitation' : 'Generate Link'}
      </button>

      {inviteUrl && (
        <div>
          <p>Share this invitation link:</p>
          <input type="text" readOnly value={inviteUrl} />
          <button onClick={() => navigator.clipboard.writeText(inviteUrl)}>
            Copy
          </button>
        </div>
      )}
    </form>
  );
};
```

### 3. Handling Invitation Acceptance

When a user visits a URL with an invitation token (like `https://postiz.com/?org=eyJhbGc...`), your application should:

1. Extract the token from the URL
2. Validate and process the token
3. Connect the user to the organization with the appropriate role

```tsx
// Example function to handle invitation tokens
const processInvitation = async (token) => {
  try {
    // Assuming you have a function to extract the token from URL
    // and a global auth state management
    if (isUserLoggedIn()) {
      // User is already logged in, just add them to the organization
      await joinOrganization(token);
    } else {
      // User needs to register/login first
      // Store the token to use after authentication
      storeInvitationToken(token);
      redirectToLogin();
    }
  } catch (error) {
    console.error('Failed to process invitation:', error);
  }
};

// After user registers/logs in, check for stored invitation token
const checkPendingInvitation = async () => {
  const token = getStoredInvitationToken();
  if (token) {
    await joinOrganization(token);
    clearStoredInvitationToken();
  }
};

// Join an organization with the invitation token
const joinOrganization = async (token) => {
  try {
    // Your API endpoint to accept an invitation
    await fetch('/user/join-org', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ org: token }),
    });

    // Refresh user data or redirect to the organization dashboard
    window.location.href = '/dashboard';
  } catch (error) {
    console.error('Failed to join organization:', error);
  }
};
```

## Error Handling

Common errors and how to handle them:

| HTTP Status | Error            | Meaning                                      | UI Handling                    |
| ----------- | ---------------- | -------------------------------------------- | ------------------------------ |
| 402         | Payment Required | Subscription doesn't support team members    | Display upgrade prompt         |
| 403         | Forbidden        | User doesn't have permission for this action | Show permission denied message |
| 400         | Bad Request      | Invalid input or request parameters          | Display validation error       |
| 404         | Not Found        | User not found                               | Show error message             |

## Subscription Requirements

The team members feature is only available on specific subscription tiers:

| Plan     | Team Members Feature | Max Members |
| -------- | -------------------- | ----------- |
| FREE     | ✗                    | 0           |
| STANDARD | ✗                    | 0           |
| TEAM     | ✓                    | Unlimited   |
| PRO      | ✓                    | Unlimited   |
| ULTIMATE | ✓                    | Unlimited   |

If a user on FREE or STANDARD plans attempts to access team management features, they will receive a 402 Payment Required error. Your UI should handle this by showing an appropriate upgrade prompt.
