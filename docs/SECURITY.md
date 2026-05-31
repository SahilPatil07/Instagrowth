# InstaGrowth — Security Practices

This document describes the security architecture, data handling practices, and threat mitigations built into the InstaGrowth platform. Every engineer contributing to this codebase must read and follow these guidelines.

---

## 1. Token Storage & Encryption

### Instagram Access Tokens (AES-256-GCM)
Instagram API tokens are **never stored in plaintext**. Every token is encrypted before writing to the database using `AES-256-GCM` — an authenticated encryption algorithm that provides both confidentiality and integrity validation.

- **Encryption key**: Derived from `SUPABASE_JWT_SECRET` using `crypto.scryptSync` (PBKDF equivalent).
- **IV**: A random 12-byte buffer generated fresh for every encryption operation.
- **Auth Tag**: The GCM authentication tag is stored alongside ciphertext and verified on decryption. A tampered ciphertext will throw and fail silently before any API call is attempted.
- **Storage format**: `hex(iv):hex(tag):hex(ciphertext)` — all in a single database column.

> **Rule**: Never log decrypted tokens. Never pass them to a frontend client. All Meta API calls are server-side only.

---

## 2. Authentication Architecture

### Supabase JWT (User Sessions)
- Users authenticate via **Supabase Auth** (email/password).
- Supabase issues a signed **JWT** using `SUPABASE_JWT_SECRET`.
- Our NestJS `AuthGuard` decodes and verifies this JWT on every protected request using `jsonwebtoken.verify()`.
- We extract `sub` (user ID) and `email` from the payload and attach to `request.user`.

### What We Do NOT Do
- ❌ We do not store raw passwords anywhere.
- ❌ We do not store Instagram passwords. OAuth only.
- ❌ We do not put access tokens in URL query strings.
- ❌ We do not log Authorization headers.

---

## 3. Environment Variable Security

All sensitive values are managed through environment variables, never hardcoded in source:

| Variable | Purpose | Risk if Leaked |
|:---|:---|:---|
| `SUPABASE_JWT_SECRET` | JWT verification + encryption key derivation | Complete auth bypass + token decryption |
| `META_APP_SECRET` | Meta long-lived token exchange | Account takeover of all connected IG pages |
| `RAZORPAY_KEY_SECRET` | Webhook + payment signature verification | Fake payment events |
| `GEMINI_API_KEY` | AI generation calls | Billing abuse |
| `REDIS_PASSWORD` | Queue access | Queue poisoning |

**Rules:**
- ✅ Use `.env` locally, never commit it to Git (`.gitignore` already excludes it).
- ✅ In production, use **environment variables injected via your hosting provider** (e.g., Railway, Render, AWS ECS Task Definitions).
- ✅ Rotate secrets immediately if a leak is suspected.
- ✅ Never put secrets in `app.json`, `package.json`, or any frontend-bundled file.

---

## 4. Meta Webhook Integrity Verification

Every webhook payload arriving at `POST /webhooks/meta` should be verified using `X-Hub-Signature-256`:

```typescript
// Recommended implementation for production
import * as crypto from 'crypto';

function verifyMetaSignature(rawBody: string, signature: string, appSecret: string): boolean {
  const expected = 'sha256=' + crypto
    .createHmac('sha256', appSecret)
    .update(rawBody)
    .digest('hex');
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
}
```

> **Note**: Use `crypto.timingSafeEqual` — not `===` — to prevent timing attack vulnerabilities.

---

## 5. Razorpay Payment Integrity

Every payment verification and webhook event uses HMAC-SHA256 signature checks:
- **Frontend callback**: `HMAC(paymentId|subscriptionId, RAZORPAY_KEY_SECRET)`
- **Webhook event**: `HMAC(JSON.stringify(payload), RAZORPAY_WEBHOOK_SECRET)`

**Never activate a subscription or upgrade a user without a verified signature.**

---

## 6. Rate Limiting & DDoS Protection

- The `POST /webhooks/meta` endpoint is the highest-traffic surface. It offloads to Redis immediately and returns `200 OK` in under 100ms.
- For API endpoints, implement rate limiting in production using `@fastify/rate-limit`:
  ```
  Max: 100 requests per minute per IP (general API)
  Max: 10 requests per minute per IP (auth endpoints)
  ```

---

## 7. Data Minimisation (DPDPA Compliance)

- We only request and store the minimum Instagram data needed to send DMs and read comments.
- We do **not** store media content (photos/videos) from Instagram.
- We do **not** train AI models on user conversation data.
- Conversation messages are stored for up to **90 days** for inbox history, then automatically purged by a scheduled cleanup job (to be implemented in v1.1).

---

## 8. Incident Response

If a security incident is detected:

1. Immediately rotate all affected credentials (`SUPABASE_JWT_SECRET`, `META_APP_SECRET`, `RAZORPAY_KEY_SECRET`).
2. Notify affected users within **72 hours** as required by India's DPDPA 2023.
3. Report to CERT-In within **6 hours** of discovery (as required for cybersecurity incidents).
4. Log the incident in `docs/TROUBLESHOOTING.md` with timestamp, root cause, and remediation steps.
5. Conduct a post-mortem and update this document.

---

## 9. Dependency Security

- Run `npm audit` before every release to catch known CVEs in dependencies.
- Keep Prisma, NestJS, and Expo updated to their latest stable versions.
- Never use `--force` to bypass audit warnings without explicit review.
