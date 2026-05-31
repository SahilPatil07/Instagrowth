# InstaGrowth — Local Development Setup Guide

Follow these steps to set up and run the InstaGrowth full-stack application on your local machine.

---

## 1. Prerequisites

Ensure you have the following installed:
* **Node.js** (v18.x or v20.x recommended)
* **npm** or **yarn**
* **Git**
* **Redis Server** (or an active serverless instance via Upstash)
* **PostgreSQL Database** (or an active free tier Supabase instance)

---

## 2. Clone and Install Dependencies

1. Initialize the monorepo dependencies from the root folder:
   ```bash
   cd C:\Users\sahil\.gemini\antigravity\scratch\insta-growth-app
   npm install
   ```

2. Generate Prisma client bindings for the database model:
   ```bash
   npm run db:generate --workspace=apps/backend
   ```

---

## 3. Environment Configurations

Create a `.env` file in the root directory and copy the contents from `.env.example`:
```bash
cp .env.example .env
```

Ensure all keys are populated:
* `DATABASE_URL` and `DIRECT_URL`: Found under your Supabase Project Settings -> Database.
* `SUPABASE_JWT_SECRET`: Found under Supabase Settings -> API. Used for decoding JWT logins.
* `META_APP_ID` & `META_APP_SECRET`: Found in the Meta Developer Console under your registered App Dashboard.
* `META_VERIFY_TOKEN`: A custom random string you set here (and copy into your Meta Webhook setup).
* `GEMINI_API_KEY`: Found under Google AI Studio.
* `RAZORPAY_KEY_ID` & `RAZORPAY_KEY_SECRET`: Found in your Razorpay Dashboard under API Keys (Test mode).

---

## 4. Run Database Migrations

Apply the database schema to your Supabase PostgreSQL instance:
```bash
cd apps/backend
npx prisma db push
```

---

## 5. Startup Commands

### Start Redis
Ensure your local Redis server is active:
```bash
# On Windows via WSL or native Redis
redis-server
```

### Run NestJS Backend
Start the backend server in development watch mode:
```bash
npm run backend:dev
```
The server will run on `http://localhost:3000`. You can test API health at `http://localhost:3000/api/profile`.

### Run Expo Mobile Client
Start the Expo bundler:
```bash
npm run mobile:start
```
Press:
* `i` to launch in the iOS Simulator.
* `a` to launch in the Android Emulator.
* Scan the QR code with the Expo Go app on a physical device.

---

## 6. Testing Webhooks Locally

Since Meta needs a public HTTPS endpoint to send webhook notifications, use **ngrok** or **localtunnel** to forward your local port 3000:
```bash
ngrok http 3000
```
Copy the secure forwarding URL (e.g. `https://1234.ngrok-free.app`) and configure it in your Meta App Settings:
* **Callback URL:** `https://1234.ngrok-free.app/api/webhooks/meta`
* **Verify Token:** The same string set in your `.env` as `META_VERIFY_TOKEN`.
