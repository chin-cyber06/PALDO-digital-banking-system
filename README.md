# PALDO

*Bank with Ease, Build with Peace.*

PALDO is a digital banking web app for everyday money management: customers hold accounts, move money,
pay bills and save toward goals, while administrators maintain the bill catalogue. This repository is
the frontend. It talks to a REST API, or to built-in simulated services for development and demos.

> Prototype notice: in mock mode, accounts, balances and logins are simulated in your browser. Never enter real banking details.

## Features

**Customer:** registration, login, forgot password · dashboard with balance, spending chart and recent activity · accounts (open new, details, frozen/closed states) · deposit, withdraw and transfer (saved beneficiary, another PALDO account, other bank, one-time code) · beneficiaries · bill payments · savings goals · transaction history with search, filters and downloadable receipts · notifications · profile, password, notification and security settings, login sessions · light/dark mode, English/Filipino (navigation, menu, greeting, Settings) · offline mode.

**Admin:** dashboard, bill biller management, bill category management. Admins are kept out of customer screens and customers out of `/admin` (403 page).

Not implemented: working two-factor/biometric enforcement (toggles are saved only), pagination, real email/SMS/push.

## Tech stack

Nuxt 4 (client-side SPA), Vue 3, JavaScript, Pinia, Zod, Tailwind CSS v4 with PALDO design tokens, Lucide icons.
API calls use `$fetch` through `services/`. Money is handled as integer centavos.

## Getting started

Requires Node.js 20.19+ (22 recommended, see `.nvmrc`).

```bash
npm install
cp .env.example .env      # Windows PowerShell: Copy-Item .env.example .env
npm run dev               # http://localhost:3000
```

| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm run preview` | Production build / serve it locally |
| `npm run test:logic` | Logic tests (Node only). Add a name to run one suite, e.g. `npm run test:logic -- auth` |

## Configuration

| Variable | Purpose |
|---|---|
| `NUXT_PUBLIC_USE_MOCKS` | `true` uses simulated services; `false` uses the real API. Defaults to `true` in development and `false` in production builds. |
| `NUXT_PUBLIC_API_BASE_URL` | Backend URL without a trailing slash, used when mocks are off. |
