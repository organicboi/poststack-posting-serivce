# Billing API Documentation

This document outlines the API endpoints for managing subscription billing within the Postiz platform. These endpoints allow you to subscribe to different plans, manage your subscription, and test billing functionality in development without actual payments.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Authentication](#authentication)
3. [Subscription Tiers](#subscription-tiers)
4. [API Endpoints](#api-endpoints)
   - [Get Current Subscription](#get-current-subscription)
   - [Get Available Subscription Tiers](#get-available-subscription-tiers)
   - [Subscribe to a Plan](#subscribe-to-a-plan)
   - [Access Billing Portal](#access-billing-portal)
   - [Cancel Subscription](#cancel-subscription)
   - [Change Subscription Plan (Prorate)](#change-subscription-plan-prorate)
   - [Check Subscription Status](#check-subscription-status)
   - [Finish Trial](#finish-trial)
   - [Check Trial Status](#check-trial-status)
5. [Special Features](#special-features)
   - [Lifetime Deal](#lifetime-deal)
6. [Development Testing](#development-testing)
   - [Testing Without Payments](#testing-without-payments)
   - [Simulating Different Subscription Tiers](#simulating-different-subscription-tiers)
7. [Frontend Implementation Guide](#frontend-implementation-guide)
8. [Error Handling](#error-handling)

## Prerequisites

- You need to be authenticated as a user with ADMIN or SUPERADMIN role to access most billing endpoints
- For development testing, you'll need to set up your environment as described in the [Development Testing](#development-testing) section

## Authentication

All API requests must include the user's authentication token in the header:

```
Authorization: Bearer {token}
```

## Subscription Tiers

The system supports the following subscription tiers:

1. **FREE**: Basic tier with limited features
2. **STANDARD**: Standard tier with more features
3. **TEAM**: Team tier that includes team members functionality
4. **PRO**: Professional tier with advanced features
5. **ULTIMATE**: Ultimate tier with all features

Each tier has different pricing for monthly and yearly billing periods:

| Plan     | Monthly Price | Yearly Price | Team Members | Notes                    |
| -------- | ------------- | ------------ | ------------ | ------------------------ |
| FREE     | $0            | $0           | No           | Limited features         |
| STANDARD | $29           | $278         | No           | No team members          |
| TEAM     | $39           | $374         | Yes          | Unlimited team members   |
| PRO      | $49           | $470         | Yes          | Unlimited team members   |
| ULTIMATE | $99           | $950         | Yes          | All features, all limits |

## API Endpoints

### Get Current Subscription

Retrieves the current subscription details for the organization.

**Endpoint:** `GET /billing`

**Request Headers:**

- `Authorization: Bearer {token}`

**Response:**

```json
{
  "id": "subscription-id",
  "organizationId": "org-id",
  "subscriptionTier": "TEAM",
  "period": "MONTHLY",
  "totalChannels": 10,
  "isLifetime": false,
  "createdAt": "2023-04-01T12:00:00.000Z",
  "expiresAt": null
}
```

If no subscription exists, the response will be `null`.

### Get Available Subscription Tiers

Retrieves all available subscription tiers and their details.

**Endpoint:** `GET /user/subscription/tiers`

**Request Headers:**

- `Authorization: Bearer {token}`

**Response:**

```json
{
  "FREE": {
    "current": "FREE",
    "month_price": 0,
    "year_price": 0,
    "channel": 0,
    "posts_per_month": 0,
    "team_members": false,
    "community_features": false,
    "featured_by_gitroom": false,
    "ai": false,
    "import_from_channels": false,
    "image_generator": false,
    "public_api": false,
    "webhooks": 0,
    "autoPost": false,
    "generate_videos": 0,
    "image_generation_count": 0
  },
  "STANDARD": {
    "current": "STANDARD",
    "month_price": 29,
    "year_price": 278,
    "channel": 5,
    "posts_per_month": 400,
    "team_members": false,
    "community_features": false,
    "featured_by_gitroom": false,
    "ai": true,
    "import_from_channels": true,
    "image_generator": false,
    "public_api": true,
    "webhooks": 2,
    "autoPost": false,
    "generate_videos": 3,
    "image_generation_count": 20
  }
  // Additional tiers...
}
```

### Subscribe to a Plan

Creates a new subscription or updates an existing one.

**Endpoint:** `POST /billing/subscribe`

**Request Headers:**

- `Authorization: Bearer {token}`
- `Content-Type: application/json`

**Request Body:**

```json
{
  "period": "MONTHLY",
  "billing": "TEAM",
  "utm": "",
  "tolt": ""
}
```

| Parameter | Type   | Description                                                 |
| --------- | ------ | ----------------------------------------------------------- |
| period    | string | Billing period, either "MONTHLY" or "YEARLY"                |
| billing   | string | Subscription tier: "STANDARD", "TEAM", "PRO", or "ULTIMATE" |
| utm       | string | Optional UTM tracking code                                  |
| tolt      | string | Optional tracking token                                     |

**Response:**

When creating a new subscription:

```json
{
  "id": "checkout-session-id"
}
```

When upgrading/changing an existing subscription:

```json
{
  "id": "subscription-id"
}
```

Or for cases where the customer needs to manage payment methods:

```json
{
  "portal": "https://billing.stripe.com/session/..."
}
```

### Access Billing Portal

Generates a link to the Stripe billing portal where users can manage their subscription, payment methods, etc.

**Endpoint:** `GET /billing/portal`

**Request Headers:**

- `Authorization: Bearer {token}`

**Response:**

```json
{
  "portal": "https://billing.stripe.com/session/..."
}
```

### Cancel Subscription

Cancels the current subscription at the end of the billing period.

**Endpoint:** `POST /billing/cancel`

**Request Headers:**

- `Authorization: Bearer {token}`
- `Content-Type: application/json`

**Request Body:**

```json
{
  "feedback": "Reason for cancellation"
}
```

**Response:**

```json
{
  "ok": true
}
```

### Change Subscription Plan (Prorate)

Changes the subscription plan, prorating the cost for the remaining billing period.

**Endpoint:** `POST /billing/prorate`

**Request Headers:**

- `Authorization: Bearer {token}`
- `Content-Type: application/json`

**Request Body:**

```json
{
  "period": "MONTHLY",
  "billing": "PRO",
  "utm": "",
  "tolt": ""
}
```

**Response:**

```json
{
  "id": "subscription-id"
}
```

### Check Subscription Status

Checks the status of a subscription based on its ID.

**Endpoint:** `GET /billing/check/:id`

**Request Headers:**

- `Authorization: Bearer {token}`

**URL Parameters:**

- `id`: The subscription ID to check

**Response:**

```json
{
  "status": "active"
}
```

### Finish Trial

Ends the trial period for the current organization.

**Endpoint:** `POST /billing/finish-trial`

**Request Headers:**

- `Authorization: Bearer {token}`

**Response:**

```json
{
  "finish": true
}
```

### Check Trial Status

Checks whether the trial period has finished.

**Endpoint:** `GET /billing/is-trial-finished`

**Request Headers:**

- `Authorization: Bearer {token}`

**Response:**

```json
{
  "finished": true
}
```

## Special Features

### Lifetime Deal

Activates a lifetime subscription deal using a special code.

**Endpoint:** `POST /billing/lifetime`

**Request Headers:**

- `Authorization: Bearer {token}`
- `Content-Type: application/json`

**Request Body:**

```json
{
  "code": "lifetime-deal-code"
}
```

**Response:**

```json
{
  "success": true
}
```

## Development Testing

### Testing Without Payments

For development purposes, you can test subscription features without setting up actual payment processing. Here's how:

1. **Environment Setup**:

   Make sure the `STRIPE_PUBLISHABLE_KEY` environment variable is **not** set in your `.env` file during development. This will automatically enable development mode where the payment requirements are bypassed.

   ```
   # .env file (remove or comment out this line)
   # STRIPE_PUBLISHABLE_KEY=pk_test_...
   ```

2. **Default Access Level**:

   When `STRIPE_PUBLISHABLE_KEY` is not set, the system automatically assigns the PRO tier permissions to all users, allowing you to test premium features without payment.

   The relevant code that handles this is in the permissions service:

   ```typescript
   // From permissions.service.ts
   if (!process.env.STRIPE_PUBLISHABLE_KEY) {
     // Give access to all requested permissions when in development mode
     for (const [action, section] of requestedPermission) {
       can(action, section);
     }
     return build({
       detectSubjectType: (item) => item.constructor,
     });
   }
   ```

3. **Simulating Different Subscription Levels**:

   To test different subscription tiers, you can manually add a subscription to the organization using the special admin endpoint:

   ```typescript
   // Example using fetch API
   await fetch('/billing/add-subscription', {
     method: 'POST',
     headers: {
       'Content-Type': 'application/json',
       Authorization: 'Bearer YOUR_TOKEN',
     },
     body: JSON.stringify({
       subscription: 'TEAM', // or 'STANDARD', 'PRO', 'ULTIMATE'
     }),
   });
   ```

   Note: This endpoint requires SUPERADMIN privileges and is intended for development use only.

### Simulating Different Subscription Tiers

To test frontend components with different subscription tiers, follow these steps:

1. Remove the `STRIPE_PUBLISHABLE_KEY` from your environment variables
2. Ensure you're logged in as a SUPERADMIN user
3. Use the `/billing/add-subscription` endpoint to assign a specific subscription tier
4. Test your UI components and features with the selected tier

## Frontend Implementation Guide

### 1. Subscription Tier Selection Component

Create a component for selecting and displaying subscription tiers:

```tsx
// Example React component
const SubscriptionSelector = () => {
  const [selectedTier, setSelectedTier] = useState('TEAM');
  const [billingPeriod, setBillingPeriod] = useState('MONTHLY');
  const [tiers, setTiers] = useState({});
  const [loading, setLoading] = useState(true);
  const fetch = useFetch();

  useEffect(() => {
    async function loadTiers() {
      try {
        const response = await fetch('/user/subscription/tiers');
        const data = await response.json();
        setTiers(data);
        setLoading(false);
      } catch (error) {
        console.error('Failed to load subscription tiers:', error);
      }
    }

    loadTiers();
  }, []);

  const handleSubscribe = async () => {
    try {
      const response = await fetch('/billing/subscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          period: billingPeriod,
          billing: selectedTier,
          utm: '',
          tolt: '',
        }),
      });

      const data = await response.json();

      if (data.id) {
        // Redirect to checkout or show success message
        window.location.href = `/checkout?session=${data.id}`;
      } else if (data.portal) {
        // Redirect to billing portal
        window.location.href = data.portal;
      }
    } catch (error) {
      console.error('Failed to subscribe:', error);
    }
  };

  if (loading) {
    return <div>Loading subscription options...</div>;
  }

  return (
    <div>
      <h2>Choose a Subscription Plan</h2>

      <div className="billing-toggle">
        <button
          className={billingPeriod === 'MONTHLY' ? 'active' : ''}
          onClick={() => setBillingPeriod('MONTHLY')}
        >
          Monthly
        </button>
        <button
          className={billingPeriod === 'YEARLY' ? 'active' : ''}
          onClick={() => setBillingPeriod('YEARLY')}
        >
          Yearly (Save 20%)
        </button>
      </div>

      <div className="subscription-tiers">
        {Object.entries(tiers).map(([key, tier]) => {
          if (key === 'FREE') return null; // Skip FREE tier

          // @ts-ignore
          const price =
            billingPeriod === 'MONTHLY' ? tier.month_price : tier.year_price;

          return (
            <div
              key={key}
              className={`tier-card ${selectedTier === key ? 'selected' : ''}`}
              onClick={() => setSelectedTier(key)}
            >
              <h3>{key}</h3>
              <div className="price">
                ${price}/{billingPeriod === 'MONTHLY' ? 'month' : 'year'}
              </div>
              <ul className="features">
                {/* @ts-ignore */}
                <li>{tier.channel} channels</li>
                {/* @ts-ignore */}
                <li>
                  {tier.posts_per_month > 10000
                    ? 'Unlimited'
                    : tier.posts_per_month}{' '}
                  posts per month
                </li>
                {/* @ts-ignore */}
                {tier.team_members && <li>✓ Team members</li>}
                {/* Add more features as needed */}
              </ul>
            </div>
          );
        })}
      </div>

      <button onClick={handleSubscribe} className="subscribe-button">
        Subscribe to {selectedTier}
      </button>
    </div>
  );
};
```

### 2. Current Subscription Component

Create a component to display and manage the current subscription:

```tsx
// Example React component
const CurrentSubscription = () => {
  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(true);
  const fetch = useFetch();

  useEffect(() => {
    async function loadSubscription() {
      try {
        const response = await fetch('/billing');
        const data = await response.json();
        setSubscription(data);
        setLoading(false);
      } catch (error) {
        console.error('Failed to load subscription:', error);
        setLoading(false);
      }
    }

    loadSubscription();
  }, []);

  const handleManageSubscription = async () => {
    try {
      const response = await fetch('/billing/portal');
      const data = await response.json();

      if (data.portal) {
        window.location.href = data.portal;
      }
    } catch (error) {
      console.error('Failed to get billing portal:', error);
    }
  };

  const handleCancelSubscription = async () => {
    const feedback = prompt("Please tell us why you're cancelling:");

    if (feedback) {
      try {
        await fetch('/billing/cancel', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ feedback }),
        });

        // Refresh the subscription data
        const response = await fetch('/billing');
        const data = await response.json();
        setSubscription(data);

        alert(
          'Your subscription has been cancelled and will end at the current billing period.'
        );
      } catch (error) {
        console.error('Failed to cancel subscription:', error);
      }
    }
  };

  if (loading) {
    return <div>Loading subscription details...</div>;
  }

  if (!subscription) {
    return (
      <div>
        <p>You don't have an active subscription.</p>
        <button onClick={() => (window.location.href = '/subscribe')}>
          Subscribe Now
        </button>
      </div>
    );
  }

  return (
    <div>
      <h2>Your Subscription</h2>
      <div className="subscription-details">
        <p>
          <strong>Plan:</strong> {subscription.subscriptionTier}
        </p>
        <p>
          <strong>Billing Period:</strong> {subscription.period}
        </p>
        <p>
          <strong>Channels:</strong> {subscription.totalChannels}
        </p>
        {subscription.expiresAt && (
          <p>
            <strong>Expires On:</strong>{' '}
            {new Date(subscription.expiresAt).toLocaleDateString()}
          </p>
        )}
        {subscription.isLifetime && (
          <p>
            <strong>Type:</strong> Lifetime Deal
          </p>
        )}
      </div>

      <div className="subscription-actions">
        <button onClick={handleManageSubscription}>Manage Subscription</button>
        {!subscription.isLifetime && (
          <button onClick={handleCancelSubscription} className="cancel-button">
            Cancel Subscription
          </button>
        )}
      </div>
    </div>
  );
};
```

### 3. Development Testing Component

Create a component for testing different subscription tiers in development:

```tsx
// Example React component - DEVELOPMENT ONLY
const SubscriptionTester = () => {
  const [selectedTier, setSelectedTier] = useState('TEAM');
  const fetch = useFetch();

  const setSubscription = async () => {
    try {
      await fetch('/billing/add-subscription', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          subscription: selectedTier,
        }),
      });

      alert(`Subscription set to ${selectedTier} for testing`);
      window.location.reload();
    } catch (error) {
      console.error('Failed to set test subscription:', error);
      alert('Error: Only SUPERADMIN users can set test subscriptions');
    }
  };

  // Only show this component in development environment
  if (process.env.NODE_ENV !== 'development') {
    return null;
  }

  return (
    <div className="dev-panel">
      <h3>Development Testing</h3>
      <p>Select a subscription tier for testing:</p>
      <select
        value={selectedTier}
        onChange={(e) => setSelectedTier(e.target.value)}
      >
        <option value="FREE">FREE</option>
        <option value="STANDARD">STANDARD</option>
        <option value="TEAM">TEAM</option>
        <option value="PRO">PRO</option>
        <option value="ULTIMATE">ULTIMATE</option>
      </select>
      <button onClick={setSubscription}>Set Test Subscription</button>
      <p className="warning">
        Note: This is for development testing only and requires SUPERADMIN
        privileges
      </p>
    </div>
  );
};
```

## Error Handling

Common errors and how to handle them:

| HTTP Status | Error            | Meaning                             | UI Handling                    |
| ----------- | ---------------- | ----------------------------------- | ------------------------------ |
| 401         | Unauthorized     | User is not authenticated           | Redirect to login              |
| 403         | Forbidden        | User doesn't have permission        | Show permission denied message |
| 400         | Bad Request      | Invalid input or request parameters | Display validation error       |
| 402         | Payment Required | Payment failed or required          | Show payment UI                |
| 500         | Server Error     | Internal server error               | Show generic error message     |

When testing in development mode, most permission-based errors will be bypassed when `STRIPE_PUBLISHABLE_KEY` is not set in the environment variables.
