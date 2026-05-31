# InstaGrowth — REST API Reference

Base URL (local development): `http://localhost:3000/api`

All protected endpoints require the header:
```
Authorization: Bearer <supabase_jwt_token>
```

---

## Auth Endpoints

### `GET /auth/profile`
Returns the current authenticated user's ID and email decoded from JWT.

**Headers:** `Authorization: Bearer <token>`

**Response 200:**
```json
{ "userId": "uuid", "email": "user@example.com" }
```

---

### `POST /auth/meta/callback`
Exchanges a Meta OAuth code for long-lived tokens and connects Instagram Business accounts.

**Headers:** `Authorization: Bearer <token>`

**Body:**
```json
{ "code": "meta_oauth_code", "redirectUri": "instagrowth://oauth" }
```

**Response 200:**
```json
{
  "success": true,
  "accounts": [
    { "id": "uuid", "username": "your_brand", "instagramId": "17841400000000" }
  ]
}
```

---

## User Endpoints

### `GET /users/me`
Returns the full user profile including linked Instagram accounts and active subscription.

**Response 200:**
```json
{
  "id": "uuid",
  "email": "user@example.com",
  "name": "Growth Creator",
  "subscriptionTier": "STARTER",
  "accounts": [ { "id": "uuid", "username": "brand", "isConnected": true } ],
  "subscriptions": [ { "status": "ACTIVE", "planId": "plan_xxx" } ]
}
```

---

### `PATCH /users/me`
Updates the user's name or avatar URL.

**Body:**
```json
{ "name": "New Name", "avatarUrl": "https://cdn.example.com/avatar.png" }
```

---

## Automations Endpoints

### `GET /automations`
Returns all automation rules created by the current user.

**Response 200:**
```json
[
  {
    "id": "uuid",
    "name": "Viral Reels Trigger",
    "type": "COMMENT_TO_DM",
    "status": "ACTIVE",
    "triggerKeyword": "GROW",
    "dmMessageTemplate": "Here is your link: https://...",
    "instagramAccount": { "username": "brand_page" }
  }
]
```

---

### `POST /automations`
Creates a new automation rule.

**Body:**
```json
{
  "instagramAccountId": "uuid",
  "type": "COMMENT_TO_DM",
  "name": "Reels Funnel",
  "triggerKeyword": "GROW",
  "dmMessageTemplate": "Hey! Here's the link you asked for..."
}
```

**Types:** `COMMENT_TO_DM` | `KEYWORD_REPLY` | `AI_AGENT`

---

### `PATCH /automations/:id`
Updates an existing automation (toggle status, update keyword, etc.)

**Body:**
```json
{ "status": "PAUSED" }
```

---

### `DELETE /automations/:id`
Deletes an automation rule permanently.

---

## Conversations Endpoints

### `GET /conversations`
Returns all conversation threads across the user's connected accounts.

**Response 200:**
```json
[
  {
    "id": "uuid",
    "username": "rahul_codes",
    "status": "ACTIVE",
    "instagramAccount": { "username": "brand_page" },
    "messages": [ { "content": "Is coaching online?", "timestamp": "..." } ]
  }
]
```

---

### `GET /conversations/:id/messages`
Returns the full message history for a specific thread.

**Response 200:**
```json
[
  { "id": "uuid", "senderType": "USER", "content": "Hi!", "timestamp": "..." },
  { "id": "uuid", "senderType": "BOT", "content": "Hello! How can I help?", "timestamp": "..." }
]
```

---

### `POST /conversations/:id/messages`
Sends a manual message as the account owner. Automatically triggers 24h AI handover.

**Body:**
```json
{ "text": "Hi, I'll personally help you with this!" }
```

---

### `POST /conversations/:id/handover`
Explicitly pauses AI automation for a conversation for 24 hours.

**Response 200:**
```json
{ "success": true, "expiresAt": "2026-06-01T15:00:00.000Z" }
```

---

## Payments Endpoints

### `POST /payments/subscribe`
Creates a Razorpay subscription for the selected tier.

**Body:**
```json
{ "tier": "GROWTH" }
```

**Tiers:** `STARTER` | `GROWTH` | `AGENCY_PRO`

**Response 200:**
```json
{
  "subscriptionId": "sub_xxx",
  "keyId": "rzp_live_xxx",
  "mode": "production"
}
```

---

### `POST /payments/verify`
Verifies the HMAC signature from Razorpay checkout callback.

**Body:**
```json
{
  "razorpayPaymentId": "pay_xxx",
  "razorpaySubscriptionId": "sub_xxx",
  "razorpaySignature": "hmac_sha256_signature"
}
```

---

### `POST /payments/razorpay/webhook`
Public endpoint receiving Razorpay lifecycle events (subscription charged, cancelled, failed).
No auth header required. Signature verified via `x-razorpay-signature` header.

---

## Analytics Endpoints

### `GET /analytics/dashboard`
Returns aggregated growth stats for all connected accounts.

**Response 200:**
```json
{
  "followersGained": 184,
  "messagesAutomated": 342,
  "leadsCaptured": 56,
  "conversionRate": 88,
  "chartData": [
    { "date": "Mon", "automated": 24, "comments": 32, "followers": 8 }
  ]
}
```

---

## Webhook Endpoints (Meta)

### `GET /webhooks/meta`
Meta webhook verification handshake. Responds with `hub.challenge`.
**No auth required.**

### `POST /webhooks/meta`
Receives Instagram event payloads. Immediately queues and returns `200 OK`.
**No auth required.** Signature can be verified via `X-Hub-Signature-256`.

---

## Error Format

All errors return a structured JSON payload:
```json
{
  "statusCode": 400,
  "timestamp": "2026-05-31T09:00:00.000Z",
  "path": "/api/automations",
  "message": "Trigger keyword is required for this automation type"
}
```
