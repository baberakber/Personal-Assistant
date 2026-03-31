# Xerostop Personal Assistant

Personal and business finance assistant: track expenses, investments, budgets, fixed costs, P&L, and personal productivity (notes, tasks, habits, health, savings). Add data manually in the app or via Telegram.

## Tech Stack

### Frontend
- **Framework**: Next.js 14 (App Router) on top of **React 18**
- **Language**: TypeScript
- **Styling/UI**: Tailwind CSS (with custom CSS variables), custom components
- **Charts**: Recharts for business and personal overview charts

### Backend / API
- **Runtime**: Node.js (Next.js server runtime)
- **APIs**: Next.js app router API routes under `app/api/*`
  - Examples: `/api/businesses`, `/api/businesses/comparison`, `/api/personal/overview`, `/api/user/currency`, etc.
- **Domain logic**:
  - Business finance: businesses, expenses, incomes, assets, budgets, fixed costs, investments, P&L
  - Personal finance: personal expenses, budgets, incomes, subscriptions, savings goals
  - Productivity & health: notes, tasks, habits + logs, health entries

### Authentication

- **Library**: NextAuth (`next-auth`)
- **Provider**: Credentials provider (email + password) configured in `lib/auth.ts`
- **Session strategy**: JWT (`session: { strategy: "jwt" }`)
- **Password storage**: Hashed with `bcryptjs` into the `User.passwordHash` field
- **Auth storage models** (via Prisma):
  - `User`, `Account`, `Session`, `VerificationToken`
- **Custom behavior**:
  - JWT callback adds `id` and `email` to the token
  - Session callback attaches `id` and `email` onto `session.user`
  - Sign-in page: `/login`

### Database / ORM

- **ORM**: Prisma (`@prisma/client`, `prisma` CLI)
- **Current provider**: PostgreSQL
  - `datasource db { provider = "postgresql"; url = env("DATABASE_URL") }` in `prisma/schema.prisma`
- **Client**: `lib/db.ts` exports a shared `PrismaClient` instance
- **Main models**:
  - Core auth: `User`, `Account`, `Session`, `VerificationToken`
  - Business finance: `Business`, `Expense`, `Income`, `Asset`, `Budget`, `FixedCost`, `Investment`
  - Personal finance: `PersonalExpense`, `PersonalBudget`, `PersonalIncome`, `PersonalSubscription`, `SavingsGoal`
  - Productivity & health: `Note`, `Task`, `Habit`, `HabitLog`, `HealthEntry`

> **Production note:** This project is configured to use **PostgreSQL** via Prisma. For local dev you can run a local Postgres instance or point `DATABASE_URL` at a managed Postgres service.

## Setup

1. Copy `.env.example` to `.env` and set at least:
   - `NEXTAUTH_SECRET` (e.g. output of `openssl rand -base64 32`)
   - For production: `NEXTAUTH_URL` and a proper `DATABASE_URL` if you move off SQLite.
2. Install and generate DB:

   ```bash
   npm install
   npx prisma generate
   npx prisma db push
   ```

3. Run the app:

   ```bash
   npm run dev
   ```

4. Open http://localhost:3000, register, then use **Personal** and **Business** sections.

## Deployment Notes (e.g. Hostinger + Custom Domain)

- This is a **full‑stack Next.js app** (SSR, API routes, NextAuth), **not** a static-only site.
- For production deployment you need:
  - **Node.js hosting or a VPS** where you can run:
    - `npm install`
    - `npm run build`
    - `npm start`
  - Environment variables configured on the server:
    - `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, and `DATABASE_URL` (when using MySQL/Postgres).
- On Hostinger:
  - Use a plan that supports **Node.js / VPS**, not just static hosting.
  - Point your domain’s DNS (A record or CNAME) to the server that runs this Next.js app.
  - Optionally run behind Nginx or Hostinger’s reverse proxy so `https://your-domain.com` routes to the Node app (port 3000 or whatever you use).

## Features

- **Personal**
  - Dashboard (expenses, income, savings this month)
  - Personal expenses and categories
  - Personal budgets
  - Personal income
  - Subscriptions / recurring expenses
  - Savings goals
  - Health tracking (weight, steps, exercise, sleep)
  - Notes, tasks, habits + logs

- **Business**
  - Multiple businesses
  - Per business:
    - Expenses, investments, income, assets, fixed costs
    - Budgets
    - Overview cards & P&L
    - 6‑month bar charts and comparisons

## Messaging (Telegram)

1. Create a bot with [@BotFather](https://t.me/BotFather), get the token.
2. In `.env` set:
   - `TELEGRAM_USER_ID` = your app user id (create a user in the app, then copy from DB or add a “My ID” in settings).
   - Optional: `TELEGRAM_ALLOWED_CHAT_IDS` = comma-separated Telegram chat ids that can send commands.
3. Set the webhook (replace `YOUR_BASE_URL` and `YOUR_BOT_TOKEN`):

   ```
   https://api.telegram.org/botYOUR_BOT_TOKEN/setWebhook?url=YOUR_BASE_URL/api/messaging/telegram-webhook
   ```

4. Send messages to the bot in one of these formats:
   - `expense 50 coffee` or `expense 50 supplies office`
   - `investment 200 equipment`
   - `income 500 sales`
   - `fixed 500 rent monthly`
   - `business: "My Shop" expense 100 supplies` (target a business by name)

Data is added to your default business (or the one matching the name).
# Personal-Assistant
# Personal-Assistant
