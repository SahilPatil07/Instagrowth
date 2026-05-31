# InstaGrowth — Technical System Architecture

This document describes the high-level architecture, data models, queue patterns, and token encryption systems built into the InstaGrowth platform.

---

## 1. Data Model & Database Entities

The relational PostgreSQL database is managed via Prisma. Here is an overview of key tables:

```
+---------------+      1:N      +--------------------+
|     users     | ------------> | instagram_accounts |
+---------------+               +--------------------+
        | 1:N                             | 1:N
        |                                 v
        |                       +--------------------+
        |                       |    automations     |
        |                       +--------------------+
        v 1:N
+---------------+               +--------------------+
| subscriptions |               |   conversations    |
+---------------+               +--------------------+
        | 1:N                             | 1:N
        v                                 v
+---------------+               +--------------------+
|   payments    |               |      messages      |
+---------------+               +--------------------+
```

* **`users`**: Represents local profile accounts synced with Supabase authentication. Contains email, name, avatar, and active subscription tiers.
* **`instagram_accounts`**: Stores page tokens and link relationships. The `accessToken` is stored as an AES-256 encrypted block using the host's secret keys.
* **`automations`**: Rules defined by creators, matching keywords or establishing custom instruction sets (system prompts) for Gemini AI agents.
* **`conversations` & `messages`**: Dialogue history representing DMs received and responses sent. Used for analytics and context history in AI conversations.
* **`subscriptions` & `payments`**: Razorpay transaction registries for checking billing access tiers.

---

## 2. Webhook Ingestion & Background Queue Pipeline

To process incoming traffic spikes efficiently and comply with Meta's strict **20-second timeout window**, we offload all database modifications and AI operations into a background queue.

```
                  Meta Graph API
                       | Webhook Event (Post)
                       v
            +----------------------+
            |    NestJS Backend    | (Fastify)
            +----------------------+
                       | Immediately push event to Redis
                       | Return 200 OK (elapsed < 100ms)
                       v
            +----------------------+
            |      Redis Queue     | (BullMQ)
            +----------------------+
                       | Dequeue job asynchronously
                       v
            +----------------------+
            |    Worker Processor  |
            +----------------------+
             /                    \
            /                      \
           v                        v
[Comment Update]             [Direct Message]
  - Scan active triggers       - Check Human Handover
  - Post reply to comment      - If Active, skip AI
  - Send DM details            - Else, generate AI via Gemini
  - Save Analytics             - Send DM via Meta API
                               - Save chat history
```

---

## 3. Cryptographic Token Security (AES-256-GCM)

To protect the Facebook Page and Instagram Account Access Tokens stored in our database, we implement **AES-256-GCM** encryption at rest.

### Encryption Pipeline
1. When user links an account via Facebook OAuth, we receive the token.
2. We derive a cryptographically secure key from the `SUPABASE_JWT_SECRET` using `scryptSync`.
3. We generate a random 12-byte initialization vector (IV).
4. We encrypt the token and extract the authentication tag (for integrity validation).
5. The block is stored in the database in the hex format: `iv:tag:ciphertext`.

### Decryption Pipeline
1. When a webhook worker needs to send a DM, it requests the token for the account.
2. We retrieve the encrypted string, split it, and instantiate `crypto.createDecipheriv`.
3. We verify the authentication tag to ensure the ciphertext has not been tampered with.
4. The decrypted plaintext token is loaded into memory, used for the API call, and immediately garbage-collected.

---

## 4. Human Handover Mechanism (Takeover Mode)

To prevent AI from talking over a human business owner, we implement a 24-hour handover block:

1. When a human sends a message manually via the Inbox tab, the conversation status is set to `HANDOVER`.
2. A timestamp is written to `handoverExpiresAt` representing `now() + 24 hours`.
3. Any incoming DM webhooks received during this window bypass the AI engine. The message is stored in the DB, and a push notification is sent to the owner.
4. After 24 hours, or if the owner manually toggles "Resume AI" in the app, the conversation is marked `ACTIVE` again and AI processing resumes.
