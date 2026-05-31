# Data Deletion Policy — InstaGrowth

**Effective Date:** June 1, 2026
**Required by:** Meta Platform Terms of Service (Section 3.2 — Data Deletion)

This page explains how to request deletion of your InstaGrowth data, and specifically how to delete data that InstaGrowth collected via the Instagram/Facebook Login (Meta OAuth) integration.

---

## Option 1: Delete via the App (Recommended)

1. Open the **InstaGrowth** app on your device.
2. Navigate to **Settings → Profile**.
3. Scroll to the bottom and tap **"Delete My Account"**.
4. Confirm the deletion.

This will:
- Disconnect all linked Instagram accounts.
- Delete all conversation messages and analytics data.
- Cancel any active subscription (subject to billing cycle).
- Remove your email, name, and profile from our servers.
- Delete all encrypted Instagram API tokens.

**Data is permanently deleted within 30 days of your request.**

---

## Option 2: Email Deletion Request

Send an email to **privacy@instagrowth.in** with the subject:
```
Data Deletion Request — [Your Registered Email]
```

We will confirm receipt within **72 hours** and complete the deletion within **30 days**, in line with Meta Platform Terms and India's DPDPA 2023.

---

## Meta Login Data Deletion (Facebook-Initiated)

Meta may send InstaGrowth a data deletion request on your behalf if you remove InstaGrowth from your Facebook App settings. This is processed via our **Data Deletion Callback URL**.

When we receive this request from Meta, we will:
1. Identify your account using the `user_id` in the signed request.
2. Delete all associated Instagram tokens, conversation data, and analytics events.
3. Deactivate your account.
4. Return a confirmation code to Meta.

You can check the status of a Facebook-initiated deletion at:
```
https://instagrowth.in/data-deletion-status?id=<confirmation_code>
```

---

## What Gets Deleted

| Data Category | Deleted? |
|:---|:---|
| Name & email | ✅ Yes |
| Instagram access tokens | ✅ Yes (immediately) |
| Conversation messages & DM history | ✅ Yes (within 30 days) |
| Automation rules & settings | ✅ Yes |
| Analytics events | ✅ Yes |
| Payment records | ❌ Retained for 7 years (statutory accounting obligation under Indian law) |

---

## What Happens to Your Instagram Account

Deleting your InstaGrowth account **does not affect your Instagram account itself**. Your Instagram profile, posts, followers, and messages remain intact. We simply disconnect our integration and stop accessing your account via the API.

---

## Contact

For any questions regarding data deletion:
- **Email:** privacy@instagrowth.in
- **Grievance Officer:** grievance@instagrowth.in
- **Response time:** Acknowledgement within 72 hours, completion within 30 days.
