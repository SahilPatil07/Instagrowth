# Privacy Policy — InstaGrowth

**Effective Date:** June 1, 2026
**Last Updated:** June 1, 2026
**Operator:** InstaGrowth (operated by [Your Company Name], India)
**Contact:** privacy@instagrowth.in | Grievance Officer: grievance@instagrowth.in

---

## 1. Introduction

InstaGrowth ("we", "our", "the App") is an Instagram growth automation platform that helps creators and businesses automate comment-to-DM funnels, AI-powered conversations, and growth analytics on their Instagram Business/Creator accounts.

This Privacy Policy explains what data we collect, why we collect it, how it is used, stored, and protected, and what rights you have over your data. This policy complies with:
- India's **Digital Personal Data Protection Act (DPDPA) 2023**
- **Meta Platform Terms of Service** and Instagram API data policies
- **Information Technology Act 2000** and IT (SPDI) Rules 2011

---

## 2. Data We Collect

### 2.1 Account Data (You provide directly)
- Full name and email address (for account registration)
- Password (stored as a salted hash via Supabase Auth — we never see your plaintext password)

### 2.2 Instagram Integration Data (via Meta OAuth)
When you connect your Instagram Business/Creator account, we receive:
- Your Instagram username, account ID, and linked Facebook Page ID
- A Meta API access token (encrypted with AES-256-GCM before storage)
- Incoming comment text and DM messages from your Instagram followers (for automation processing)
- Basic audience demographics and post engagement metrics (aggregated — not individual profile data)

### 2.3 Usage & Analytics Data
- Timestamps of automated responses sent
- Conversion events (e.g., comment triggered DM, lead captured)
- App usage patterns (screens visited, features used)

### 2.4 Payment Data
- Subscription tier selected
- Payment transaction IDs from Razorpay (we do **not** store raw card numbers — tokenization is handled by Razorpay under RBI e-mandate compliance)

---

## 3. How We Use Your Data

| Purpose | Legal Basis (DPDPA) |
|:---|:---|
| Operate the automation service (send DMs, post replies) | Contractual necessity |
| Generate AI-powered conversation responses | Contractual necessity |
| Analytics and growth reporting dashboard | Legitimate interest |
| Billing and subscription management | Contractual necessity |
| Security, fraud detection, abuse prevention | Legitimate interest |
| Compliance with legal obligations | Legal obligation |

We will **never**:
- Sell your data or your followers' data to third parties
- Use your Instagram follower conversations to train external AI models
- Share your data for advertising or profiling purposes unrelated to the service

---

## 4. Data Sharing

We share data only with the following service providers, strictly for the purpose of delivering the InstaGrowth service:

| Service Provider | Purpose | Data Shared |
|:---|:---|:---|
| Supabase (Ireland/US) | Database and authentication hosting | User account data, encrypted tokens |
| Upstash (EU) | Redis queue processing | Webhook event payloads (transient, deleted after processing) |
| Google (Gemini AI API) | AI-generated DM responses | Incoming message text only (no PII of your followers) |
| Razorpay (India) | Payment processing | Name, email, subscription details |
| Meta (USA) | Instagram API | Access tokens used to send DMs via their API |

All sub-processors are bound by their own data protection agreements. We conduct periodic reviews.

---

## 5. Data Retention

| Data Type | Retention Period |
|:---|:---|
| Account profile data | Until account deletion |
| Instagram tokens | Until account disconnection or deletion, then purged within 24 hours |
| Conversation messages | 90 days from creation, then auto-purged |
| Analytics events | 12 months, then auto-purged |
| Payment records | 7 years (statutory accounting requirement under Indian law) |

---

## 6. Your Rights (DPDPA 2023)

As a Data Principal under India's DPDPA 2023, you have the following rights:

1. **Right to Information** — Request a summary of what data we hold about you.
2. **Right to Correction** — Request correction of inaccurate or incomplete data.
3. **Right to Erasure** — Request deletion of your personal data (subject to legal retention requirements).
4. **Right to Nominate** — Designate another individual to exercise these rights on your behalf.
5. **Right to Grievance Redressal** — Lodge a complaint with our Grievance Officer.

To exercise any right, email: **privacy@instagrowth.in** with the subject line "Data Rights Request".

We will acknowledge within **72 hours** and resolve within **7 working days**.

---

## 7. Cookies

The mobile application does not use browser cookies. If a web dashboard is made available, it may use:
- **Essential cookies** — For session authentication
- **Analytics cookies** — For understanding usage patterns (opt-out available in settings)

---

## 8. Security

We implement the following security measures:
- AES-256-GCM encryption for all Instagram API tokens at rest
- TLS 1.3 for all data in transit
- Role-based access control on database via Supabase Row Level Security
- Regular dependency audits (`npm audit`)
- 72-hour breach notification to users and the Data Protection Board as required by DPDPA

---

## 9. Children's Privacy

InstaGrowth is intended for users aged 18 and above. We do not knowingly collect data from minors. If you believe a minor has registered, contact us immediately.

---

## 10. Changes to This Policy

We may update this policy periodically. We will notify you via email and in-app notification at least 7 days before material changes take effect. Continued use of the app after the effective date constitutes acceptance of the updated policy.

---

## 11. Grievance Officer

**Name:** [Grievance Officer Name]
**Email:** grievance@instagrowth.in
**Address:** [Company Address], India
**Response Time:** Acknowledgement within 24 hours, resolution within 7 working days.

---

## 12. Data Deletion

To delete your InstaGrowth account and all associated data, visit: **Settings → Delete Account** in the app, or email privacy@instagrowth.in.

For Meta-related data deletion requests (as required by Meta Platform Terms), see our [Data Deletion Instructions](./DATA_DELETION.md).
