# PALDO Backend Integration Guide

For the team connecting a real backend to the PALDO frontend. Read this together with the
[API Integration Contract](API_INTEGRATION_CONTRACT.md), which lists every endpoint, request and response.

## 1. The short version
1. Agree on the contract (change each endpoint's **Status** from `PROPOSED` to `CONFIRMED`).
2. Set two environment variables: `NUXT_PUBLIC_USE_MOCKS=false` and `NUXT_PUBLIC_API_BASE_URL=https://your-api/v1`.
3. If the backend's field names or shapes differ from the contract, change **only the adapter files** in `services/adapters/`.
4. Turn on one domain at a time (section 5) and run its smoke checks.
5. Delete the demo-only code (section 10).

## 2. How the frontend is layered

```
 pages / components      never call the API
        |
   Pinia stores          app/stores/*.js   (loading, error, data; the ONLY callers of services)
        |
   services/index.js     picks REAL or MOCK for each domain from NUXT_PUBLIC_USE_MOCKS
      /        \
 real                       mock
 services/*.service.js      mocks/handlers/*.mock.js     (+ mocks/data/*.json, mocks/db.js)
 services/http.js           (same method names, arguments and return shapes)
 services/adapters/*.js     (backend JSON  <->  frontend models)
```

* The **real** and **mock** implementation of a domain expose the *same methods and return the same shapes*, so a store never knows which one is running.
* Everything in `services/`, `mocks/`, `shared/` and `config/` is plain JavaScript with no Nuxt or Vue imports.
* **Verified:** a scan confirms that no page or component imports `services/` or `mocks/`; only stores and the startup plugin do.

## 3. Switching to the real backend

| Variable | Mock mode | Real mode |
|---|---|---|
| `NUXT_PUBLIC_USE_MOCKS` | `true` (default) | `false` |
| `NUXT_PUBLIC_API_BASE_URL` | ignored | e.g. `https://api.example.com/v1` (no trailing slash) |

* The values are read **at build time** for a deployed site, so on Vercel set them in *Project Settings → Environment Variables* and **redeploy** after changing them.
* With mocks off and no base URL, any call fails immediately with a clear error (`NO_API_BASE_URL`) instead of calling the wrong server.
* Mixed content: an `https` frontend cannot call an `http` API. Use `https` for the API.

## 4. Domain map (where to look for each feature)

| Domain | Real service | Adapter | Mock | Store | Screens |
|---|---|---|---|---|---|
| Authentication | `auth.service.js` | `adapters/auth.js` | `auth.mock.js`, `users.js` | `session` | Login, Register, forgot password |
| Profile | `profile.service.js` | `adapters/auth.js` | `profile.mock.js` | `session` | Settings → Profile, Change password |
| Accounts | `accounts.service.js` | `adapters/accounts.js` | `accounts.mock.js` | `accounts` | Dashboard, Accounts |
| Transactions | `transactions.service.js` | `adapters/transactions.js` | `transactions.mock.js`, `ledger.js` | `transactions` | Dashboard, History, receipts |
| Deposits | `deposits.service.js` | `adapters/transactions.js` | `deposits.mock.js` | `transactions` | Deposit |
| Withdrawals | `withdrawals.service.js` | `adapters/transactions.js` | `withdrawals.mock.js` | `transactions` | Withdraw |
| Transfers | `transfers.service.js` | `adapters/transactions.js` | `transfers.mock.js` | `transactions` | Transfer |
| Beneficiaries | `beneficiaries.service.js` | `adapters/beneficiaries.js` | `beneficiaries.mock.js` | `beneficiaries` | Beneficiaries, Transfer |
| Bills | `bills.service.js` | `adapters/bills.js` | `bills.mock.js` | `bills` | Pay bills |
| Savings goals | `goals.service.js` | `adapters/goals.js` | `goals.mock.js` | `goals` | Savings, Dashboard |
| Notifications | `notifications.service.js` | `adapters/notifications.js` | `notifications.mock.js` | `notifications` | Bell panel |
| Settings | `settings.service.js` | `adapters/settings.js` | `settings.mock.js` | `settings`, `preferences` | Settings → Notifications, Security, Preferences |
| Sessions | `sessions.service.js` | `adapters/sessions.js` | `sessions.mock.js` | `settings` | Settings → Security |
| Admin | `admin.service.js` | `adapters/admin.js`, `adapters/bills.js` | `admin.mock.js` | `admin` | Admin screens |
| Dev tools | `devtools.service.js` | n/a | `devtools.mock.js` | `settings` | "Reset sample data" (demo only) |

All paths are relative to `services/` and `mocks/handlers/`.

## 5. Recommended rollout order (with smoke checks)
Turn on mocks=false once, then test in this order. Each step needs the previous one.

| # | Domain | Smoke check |
|---|---|---|
| 1 | **Auth** | Register, log in (email and username), wrong password shows one friendly message, refresh keeps you signed in, log out. Check a locked and a deactivated user. |
| 2 | **Accounts + transactions (read-only)** | Dashboard loads accounts, balance, 7D/30D chart, recent transactions (**newest first**), History filters, receipt drawer. |
| 3 | **Deposit and withdraw** | Wrong password stays on the dialog (not logged out). Balance, History and the bell update. Double-click Confirm creates **one** transaction. |
| 4 | **Transfers** | Account lookup, ₱0 internal / ₱15 other-bank fee, wrong code, a declined transfer shows "No money was deducted", Retry uses a new reference, receiving account is credited. |
| 5 | **Beneficiaries, bills, goals** | CRUD, duplicate rejected, biller rules, goal completes at 100% and celebrates, cancel keeps history. |
| 6 | **Notifications, settings, sessions** | Unread dot, mark read, toggles persist after refresh, revoke a device. |
| 7 | **Admin** | A customer gets the 403 page; an admin change shows up on a customer's Bills page. |

Tip: add `?state=loading`, `?state=empty` or `?state=error` to any page URL to preview those states without breaking anything.

## 6. When the backend doesn't match the contract
Only the adapters know the backend's JSON. Examples:

| Difference | Fix (one place) |
|---|---|
| A field is named differently (`ref_no` instead of `reference_no`) | `services/adapters/transactions.js`, change one line |
| Money arrives as integer centavos | `Math.round(Number(x) * 100)` becomes `Number(x)` in the adapters; send centavos in the services |
| Role is `"ADMIN"` | map it to `"admin"` in `adapters/auth.js` |
| Different endpoint path | edit the matching `services/*.service.js` |
| Errors use another envelope | edit `normalizeError` in `services/http.js` |

After any change run `npm run test:logic` and update the contract file; the contract test tells you if they disagree.

## 7. Authentication
* The access token is sent as `Authorization: Bearer ...` (`services/http.js`). It is read from the session store (`app/plugins/00.services.client.js`).
* A `401` on a protected call clears the session and shows the login page. A `401` from `/auth/*` does not (so a wrong password isn't treated as an expired session).
* The sample app keeps the token in browser storage ("Remember me" persistent, otherwise per tab). **For production use an httpOnly refresh cookie** and keep the access token in memory: add `credentials: "include"` in `services/http.js`, and call `POST /auth/refresh` before `GET /me` in `session.restore()` (`app/stores/session.js`). Everything else stays the same.
* `403`/`423` on login are shown with a "Contact support" link.

## 8. Errors, money and dates
* Error envelope, codes and which field keys the forms read: contract section 4. The frontend converts snake_case `fields` keys to its camelCase form names automatically.
* Inside the frontend **all money is integer centavos** (`4825075` = ₱48,250.75). Requests send 2-decimal strings; responses may be numbers or numeric strings.
* The frontend computes the fee **to display before confirming** (`shared/constants.js`: `FEES`). The server must apply the same rule and is the authority.

## 9. Local development with a real API
* Allow the frontend origin in CORS (contract section 2), or proxy during development. A proxy option in `nuxt.config.js` (not enabled by default, untested here):
  ```js
  nitro: { devProxy: { "/api": { target: "http://localhost:8000", changeOrigin: true } } }
  ```
  with `NUXT_PUBLIC_API_BASE_URL=/api`.
* See exactly what the frontend sends: run the contract test with a dump file. It writes every request (method, path, query, headers, body) and the response fixtures to that file.
  * macOS / Linux / Git Bash: `PALDO_DUMP=requests.json npm run test:logic -- api-contract`
  * Windows PowerShell: `$env:PALDO_DUMP="requests.json"; npm run test:logic -- api-contract`

## 10. Remove the demo-only code when you're done
| What | Where |
|---|---|
| Sample users and their **plain-text passwords** | `mocks/data/users.json` (delete the whole `mocks/` folder once nothing needs it) |
| Mock registry and the real/mock switch | `services/index.js` (keep only the real services) |
| "Simulated transaction" line on exported receipts | `app/utils/receipt.js` (`simulated` option) |
| "Demo: no email is actually sent" note | `app/components/auth/ForgotPasswordModal.vue` |
| "Reset sample data" row | `app/components/settings/PreferencesTab.vue`, `settings` store, `services/devtools.service.js` |
| `useDemoMode` composable | `app/composables/useDemoMode.js` (after removing its users above) |
| `/design` component reference page | `app/pages/design.vue` |
| Demo credentials section | `README.md` |

## 11. Security checklist before launch
- [ ] No real password or key anywhere in the repository (`mocks/data/users.json` is public by design: remove it).
- [ ] httpOnly refresh cookie + in-memory access token (section 7).
- [ ] Server enforces every rule in contract section 7 (balance, idempotency, password and code checks, account status, role checks).
- [ ] Rate limiting and lockout on login, one-time codes and password confirmation.
- [ ] HTTPS everywhere; strict CORS (only your frontend origin).
- [ ] Error messages never reveal whether an email or username exists (`INVALID_CREDENTIALS` is one message).
- [ ] Add a Content-Security-Policy header on the hosting platform.

## 12. Open decisions for the backend team
See contract section 8: one-time code issuance, 2FA/biometric enforcement, pagination, refresh-token flow, lockout policy, and whether usernames may ever be changed (not built).
