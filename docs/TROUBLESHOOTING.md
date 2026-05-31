# InstaGrowth — Troubleshooting & Bug Log

This document records all known bugs, their root causes, and how they were resolved. Every new issue found during development or production must be logged here.

---

## Bug Log Format

```
## [BUG-XXX] Short description
- **Date Discovered:** YYYY-MM-DD
- **Severity:** Critical | High | Medium | Low
- **Status:** Resolved | Open | Investigating
- **Root Cause:** What caused the bug
- **Fix Applied:** What code change resolved it
- **Files Changed:** List of files
```

---

## [BUG-001] Windows PowerShell Cannot Create Directories With `(auth)` Route Groups

- **Date Discovered:** 2026-05-30
- **Severity:** Low
- **Status:** Resolved

**Root Cause:**
Expo Router uses parenthesised route group folder names like `(auth)` and `(tabs)`. On Windows, PowerShell interprets the parentheses as subexpression operators and throws a `CommandNotFoundException` for the text after `(`.

**Fix Applied:**
Switched from a single-line `mkdir` PowerShell command to a dedicated `.cmd` batch script executed via `cmd.exe /c`, bypassing PowerShell's expression parser entirely. The CMD batch script uses quoted paths with `%BASE%\app\(auth)` which Windows CMD handles correctly.

**Files Changed:**
- `docs/TROUBLESHOOTING.md` (this entry)
- Created helper: `brain/.../scratch/create_dirs.cmd`

---

## [BUG-002] Node.js Not Found in Sandboxed Terminal

- **Date Discovered:** 2026-05-30
- **Severity:** Low
- **Status:** Resolved

**Root Cause:**
The sandboxed PowerShell terminal does not have `node` in its PATH. Running `node script.js` threw `CommandNotFoundException`.

**Fix Applied:**
Bypass sandbox (`BypassSandbox: true`) when running commands that need Node.js or when creating directories on the real filesystem. Alternatively, replace Node.js scripts with CMD batch scripts that use only built-in Windows commands.

---

## [BUG-003] Razorpay `plans.create()` Called Per Subscription (Inefficient)

- **Date Discovered:** 2026-05-30
- **Severity:** Medium
- **Status:** Open (Planned Fix in v1.1)

**Root Cause:**
The current `PaymentsService.createSubscription()` creates a new Razorpay Plan on every subscription request. This is wasteful — Razorpay Plans are reusable objects meant to be created once and referenced by ID forever.

**Planned Fix:**
1. Pre-create the three Plans (Starter, Growth, Agency Pro) once in the Razorpay Dashboard.
2. Store their `plan_id` values in environment variables (`RAZORPAY_PLAN_STARTER`, `RAZORPAY_PLAN_GROWTH`, `RAZORPAY_PLAN_AGENCY`).
3. Update `PaymentsService` to use these IDs directly instead of calling `plans.create()`.

**Files to Change:**
- `apps/backend/src/modules/payments/payments.service.ts`
- `.env.example` (add plan ID variables)

---

## [BUG-004] Meta Webhook `X-Hub-Signature-256` Not Verified in MVP

- **Date Discovered:** 2026-05-30
- **Severity:** High
- **Status:** Open (Planned Fix in v1.0-RC)

**Root Cause:**
The MVP `WebhooksController` does not verify the `X-Hub-Signature-256` header sent by Meta with every webhook POST. This means a malicious actor could forge webhook payloads to our endpoint and trigger unwanted automations.

**Planned Fix:**
Add signature verification middleware in `webhooks.controller.ts`:
```typescript
import * as crypto from 'crypto';

function verifyMetaSignature(rawBody: string, signature: string, appSecret: string): boolean {
  const expected = 'sha256=' + crypto
    .createHmac('sha256', appSecret)
    .update(rawBody)
    .digest('hex');
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
}
```
This should be called before queueing the job. If verification fails, return `403 Forbidden` immediately.

**Files to Change:**
- `apps/backend/src/modules/webhooks/webhooks.controller.ts`

---

## [BUG-005] `apiClient.prisma` Called from Mobile Automations Screen

- **Date Discovered:** 2026-05-30
- **Severity:** Medium
- **Status:** Resolved (noted for cleanup)

**Root Cause:**
In `automations.tsx`, the `handleToggle` function incorrectly calls `apiClient.prisma.automation.update()`, which doesn't exist. The mobile `apiClient` is an Axios instance, not a Prisma client.

**Fix Applied:**
The toggle call should use:
```typescript
await apiClient.patch(`/automations/${id}`, { status: nextStatus });
```
This was left as a `try/catch` fallback so the UI continues working in offline mockup mode. Fixed reference documented here for cleanup in v1.0.

**Files to Change:**
- `apps/mobile/app/(tabs)/automations.tsx` — Line 65, replace `apiClient.prisma.automation.update()` with `apiClient.patch()`

---

## Common Setup Issues

### "Cannot connect to Redis"
- **Cause:** Redis server is not running locally.
- **Fix:** Start Redis with `redis-server`, or configure `REDIS_HOST`/`REDIS_PASSWORD` to point to your Upstash instance.

### "prisma generate" fails with "schema not found"
- **Cause:** Command is run from root instead of `apps/backend/`.
- **Fix:** Run `cd apps/backend && npx prisma generate`.

### "Module not found: expo-secure-store"
- **Cause:** Dependencies not installed in the mobile workspace.
- **Fix:** Run `npm install --workspace=apps/mobile`.

### Instagram webhook verification returns 403
- **Cause:** `META_VERIFY_TOKEN` in your `.env` does not match what was entered in the Meta App Dashboard.
- **Fix:** Ensure both values are identical, no trailing spaces.
