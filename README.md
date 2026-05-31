# InstaGrowth

> **Automate your Instagram growth. Compliant, AI-powered, and built for Indian creators.**

InstaGrowth is a full-stack mobile SaaS application that enables Instagram Business and Creator account owners to grow their audience through compliant automation — comment-to-DM funnels, AI-powered conversations, and growth analytics — with a monthly subscription model (India-first, INR via Razorpay).

---

## 🚀 Features

| Feature | Description |
|:---|:---|
| **Comment-to-DM Funnel** | Automatically DM followers who comment a trigger keyword on Reels or posts |
| **AI Agent (Gemini-powered)** | Conversational AI that handles DMs naturally, no flowcharts needed |
| **Keyword Reply Rules** | Instant automated responses to specific DM keywords |
| **24h Human Handover** | Take over any AI thread manually; AI pauses for 24h automatically |
| **Live Chat Inbox** | Monitor all DM threads from your phone, see AI vs human messages |
| **Growth Analytics** | Dashboard with followers gained, DMs automated, conversion rates, 7-day trends |
| **Multi-account Support** | Connect multiple Instagram Business pages per account |
| **Subscription Billing** | Razorpay subscriptions in INR with RBI e-mandate compliance |

---

## 🏗️ Tech Stack

| Layer | Technology |
|:---|:---|
| **Mobile App** | React Native + Expo (TypeScript), Expo Router |
| **UI Components** | React Native Paper (Material Design 3) |
| **State Management** | Zustand + expo-secure-store |
| **Backend** | NestJS + Fastify (TypeScript) |
| **Database** | PostgreSQL via Supabase + Prisma ORM |
| **Authentication** | Supabase Auth + Meta OAuth (Instagram Business Login) |
| **Queue Processing** | BullMQ + Redis (Upstash) |
| **AI Engine** | Google Gemini 1.5 Flash API |
| **Payments** | Razorpay (INR, recurring subscriptions) |

---

## 📁 Project Structure

```
insta-growth-app/
├── apps/
│   ├── backend/          # NestJS API server
│   │   ├── src/
│   │   │   ├── modules/  # auth, users, webhooks, conversations, automations, payments, analytics
│   │   │   ├── integrations/ # Supabase, Meta, Gemini AI, Razorpay
│   │   │   └── common/   # Guards, filters, decorators
│   │   └── prisma/       # Database schema
│   └── mobile/           # React Native + Expo app
│       ├── app/          # Expo Router screens
│       │   ├── (auth)/   # Welcome, Login, Register
│       │   └── (tabs)/   # Dashboard, Automations, Inbox, Analytics, Profile
│       └── src/          # Components, stores, hooks, constants
└── docs/                 # Full documentation suite
    ├── SETUP.md
    ├── ARCHITECTURE.md
    ├── API.md
    ├── SECURITY.md
    ├── TROUBLESHOOTING.md
    └── legal/
        ├── PRIVACY_POLICY.md
        ├── TERMS_OF_SERVICE.md
        ├── DATA_DELETION.md
        └── REFUND_POLICY.md
```

---

## 🛠️ Getting Started

See the full setup guide: **[docs/SETUP.md](./docs/SETUP.md)**

### Quick Start

```bash
# 1. Install all dependencies
npm install

# 2. Copy environment variables
cp .env.example .env
# → Fill in all values in .env

# 3. Generate Prisma database client
cd apps/backend && npx prisma db push && cd ../..

# 4. Start the backend
npm run backend:dev

# 5. In a new terminal, start the mobile app
npm run mobile:start
```

---

## 📋 Subscription Plans (India, INR)

| Plan | Price | Accounts | Conversations/mo |
|:---|:---|:---|:---|
| Starter | ₹1,499/mo | 1 | 500 |
| Creator Pro | ₹3,999/mo | 2 | 2,500 |
| Agency Pro Scale | ₹9,999/mo | 5+ | 10,000 |

---

## 🔒 Security & Compliance

- Instagram tokens encrypted with **AES-256-GCM** at rest
- All API calls server-side only — tokens never exposed to clients
- **Meta Platform Terms** compliant — uses official Instagram Graph API only
- **India DPDPA 2023** compliant — data minimisation, consent, erasure rights
- **RBI e-mandate** compliant payments via Razorpay

See: **[docs/SECURITY.md](./docs/SECURITY.md)**

---

## 📄 Legal Documents

| Document | Link |
|:---|:---|
| Privacy Policy | [docs/legal/PRIVACY_POLICY.md](./docs/legal/PRIVACY_POLICY.md) |
| Terms of Service | [docs/legal/TERMS_OF_SERVICE.md](./docs/legal/TERMS_OF_SERVICE.md) |
| Data Deletion | [docs/legal/DATA_DELETION.md](./docs/legal/DATA_DELETION.md) |
| Refund Policy | [docs/legal/REFUND_POLICY.md](./docs/legal/REFUND_POLICY.md) |

---

## ⚠️ Known Issues & Bug Log

See: **[docs/TROUBLESHOOTING.md](./docs/TROUBLESHOOTING.md)**

Key issues tracked:
- **BUG-003**: Razorpay plan created per subscription — fix planned for v1.1
- **BUG-004**: Meta webhook `X-Hub-Signature-256` verification not enforced — fix planned for v1.0-RC
- **BUG-005**: `apiClient.prisma` incorrect call in automations screen — documented for cleanup

---

## 🗺️ Roadmap

### v1.0 (MVP — Current)
- [x] Comment-to-DM Automation
- [x] AI Agent (Gemini-powered DMs)
- [x] Live Chat Inbox with Handover
- [x] Growth Analytics Dashboard
- [x] Razorpay Subscription Billing (INR)
- [x] Full documentation & legal pages

### v1.1 (Next)
- [ ] Meta webhook signature verification (BUG-004)
- [ ] Pre-created Razorpay plan IDs (BUG-003)
- [ ] Push notifications for new lead DMs
- [ ] Data export (CSV) for conversation history
- [ ] 90-day message auto-purge scheduler

### v2.0 (International)
- [ ] Multi-currency support (USD, GBP, EUR)
- [ ] Stripe integration for international payments
- [ ] Multi-language AI response detection & translation
- [ ] Team collaboration (multi-agent inbox)

---

## 🤝 Contributing

This is a private commercial codebase. If you are an authorised team member, please:
1. Create a feature branch from `main`.
2. Follow the coding standards in `docs/ARCHITECTURE.md`.
3. Log any bugs found in `docs/TROUBLESHOOTING.md`.
4. Submit a PR with a clear description of the change.

---

## 📞 Contact

- **Support:** support@instagrowth.in
- **Legal:** legal@instagrowth.in
- **Privacy / Grievance:** grievance@instagrowth.in
