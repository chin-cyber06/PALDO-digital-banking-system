# PALDO: Digital Banking Frontend

*Bank with Ease, Build with Peace.*

A complete, backend-ready **frontend** for the PALDO digital banking system, built with **Nuxt 4 + Vue 3**.
It runs entirely on its own using **simulated (mock) services**: no backend, database or real money is involved.
When the other team's API is ready, one setting switches the app from mock data to the real API.

> **Prototype notice.** Accounts, balances, transactions and logins in this project are simulated in your browser. Nothing here is a real financial service. Never enter real banking details.

## Documentation

| Document | For | What's in it |
|---|---|---|
| [`docs/API_INTEGRATION_CONTRACT.md`](docs/API_INTEGRATION_CONTRACT.md) | Backend team | Every endpoint, request and response, error codes, business rules. **Proposed vs confirmed** status. Verified against the code by tests. |
| [`docs/BACKEND_INTEGRATION_GUIDE.md`](docs/BACKEND_INTEGRATION_GUIDE.md) | Backend + frontend | How the layers work, how to switch from mocks to the API, rollout order, adapters, cleanup, security checklist. |
| [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) | Everyone | Run locally, push to GitHub, deploy on Vercel, troubleshooting. |
| [`docs/QA_REPORT.md`](docs/QA_REPORT.md) | Testers | What was verified automatically, what was not, and the full manual test checklist. |

## Quick start

Requires **Node.js 20.19+** (22 recommended).

```bash
npm install
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
npm run dev                 # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm run preview` | Production build / serve it locally |
| `npm run test:logic` | Automated logic tests (needs only Node; no install). `npm run test:logic -- api-contract` runs one suite. |

### Sample logins (mock mode)
Only these users (or an account you register in your own browser) can sign in.

Add sample users in `mocks/data/users.json`. **That file ships inside the browser bundle: never put a real password in it.**

### Mock rules (for testing)
* **Transfer one-time code:** `123456`.
* **Declined transfer:** an amount of exactly **₱13,000.00**, or a recipient account ending in **0000**, is recorded as *failed* and deducts nothing.
* **PALDO account lookup:** `1024783456001234` finds *Maria Reyes*; your own account numbers also work; frozen accounts can't receive.
* **Fees:** PALDO to PALDO ₱0.00, other banks ₱15.00, withdrawals and bill payments ₱0.00.
* **Deposit / withdraw** ask for your own password.
* **Bill test references:** Metro `8234500123` (₱100–₱50,000), AquaFlow 8–12 digits, FiberLink `FL90021144`, TeleGo `09171234567`; QuickLoad is "Unavailable".
* Each mock user has separate data. **Settings → Preferences → Reset sample data** restores a user's starting data.

## Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `NUXT_PUBLIC_USE_MOCKS` | `true` | `true` = simulated services, `false` = real backend |
| `NUXT_PUBLIC_API_BASE_URL` | *(empty)* | Backend URL, used only when mocks are off (no trailing slash) |

On Vercel, set these in *Project Settings → Environment Variables* and **redeploy** after changing them. See [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

## What's included

**Customer:** splash screen, login, registration, forgot password · dashboard with balance (hide/show), spending chart, quick actions, bills breakdown, recent transactions, goals · accounts (open new, details, frozen/closed states) · transaction history with search and filters · receipt drawer · deposit · withdraw · transfer (saved beneficiary, another PALDO account, other bank, one-time code) · beneficiaries · bills payment · savings goals (create, edit, contribute, celebrate, cancel) · downloadable/shareable receipts · notifications · profile, change password, notification and security settings, login sessions · light/dark mode · English/Filipino (navigation, menu, greeting, Settings) · offline mode · logout.
**Admin:** dashboard, manage billers, manage bill categories (changes are shared with every customer).
**System:** 403 and 404 pages, loading/empty/error/success/disabled states (preview with `?state=loading|empty|error|success|disabled`).

### Routes
`/login` `/register` · `/` `/accounts` `/history` `/deposit` `/withdraw` `/transfer` `/beneficiaries` `/bills` `/goals` `/settings` (`?tab=security`) · `/admin` `/admin/billers` `/admin/categories` (admin only) · `/design` (component reference).

## How it's built

**Stack:** Nuxt 4, Vue 3, JavaScript, Pinia, Zod, Lucide icons, Tailwind CSS v4 (installed; the look comes from the PALDO design tokens in `app/assets/css/`, with Tailwind utilities used sparingly), `$fetch` for the real API.

```
app/
  pages/ layouts/ components/    screens, shells and reusable UI (brand, base, shell, auth, dashboard,
                                 accounts, transactions, movements, transfers, beneficiaries, bills,
                                 goals, settings, admin, feedback)
  stores/                        Pinia stores: the ONLY code that calls services
  composables/ utils/ schemas/   shared logic, helpers, Zod validation schemas
  middleware/ plugins/           login and admin guards; startup wiring
  assets/css/                    design tokens and styles
  i18n/                          English and Filipino dictionaries
services/                        REAL API layer: http.js, *.service.js, adapters/ (backend JSON <-> models)
mocks/                           simulated backend: data/*.json, handlers/*.mock.js, localStorage "database"
shared/ config/                  constants, error type, money and device helpers, app settings
tests/ scripts/                  automated tests and the portable test runner
docs/                            the four documents above
```

**The one idea to remember:** every feature has a *real* service and a *mock* service with identical methods. Pages never call either one; stores do, through `services/index.js`, which picks one from `NUXT_PUBLIC_USE_MOCKS`. Money is stored as **integer centavos** inside the app (`4825075` = ₱48,250.75).

## Honest status
* **Verified by automated tests (742 assertions):** the data layer, the proposed API format (45 endpoints) and the contract document, validation helpers, receipts, translations. Details in [`docs/QA_REPORT.md`](docs/QA_REPORT.md).
* **Not yet verified:** `npm install`, `nuxt build` and how the screens look in a browser. The environment that wrote this project had no internet. Please run the manual checklist in the QA report on your first build.
* **Not built, on purpose:** changing a username (read-only; see the contract), code-based two-factor and biometrics (toggles are saved but have no effect), pagination, real email/SMS/push.
* **Translations:** Filipino text is best-effort and needs a native-speaker review.

## Project history
Built in seven phases: 1 foundation and design system · 2 login and app shell · 3 dashboard, accounts, history · 4 deposit, withdraw, transfer, beneficiaries, receipts · 5 bills and savings goals · 6 settings, sessions, admin · 7 documentation, API contract and QA.
