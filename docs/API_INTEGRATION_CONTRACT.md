# PALDO API Integration Contract

**Audience:** the backend team.  **Maintained by:** the frontend team.
**Frontend version:** 1.2.0.  **Contract status: PROPOSED.** Nothing here has been confirmed by the backend team yet.

This document describes exactly what the PALDO frontend sends and expects. It was **not written from memory**: every request example below is captured from the real frontend code, and every response example is run through the frontend's real parsing code. `npm run test:logic` fails if this document and the code ever disagree (see [Keeping this contract honest](#keeping-this-contract-honest)).

## 1. How to read this document

| Word | Meaning |
|---|---|
| **PROPOSED** | The frontend team's proposal. The backend team has not agreed to it. This is the status of **every** endpoint today. |
| **CONFIRMED** | Agreed by both teams. When you agree to an endpoint, change its Status cell to `CONFIRMED (name, date)`. Nothing is confirmed yet. |
| Source `handoff` | The route exists in the original PALDO handoff route list. |
| Source `new` | A route the frontend needs that is **not** in the handoff. Please review these first. |
| Source `fixed` | A handoff route that was inconsistent (no `:id`) and was completed. |
| Used by UI `no` | In the handoff, but the frontend does not call it (yet). |

### Where the handoff was inconsistent
* `PATCH /admin/billers` and `PATCH /admin/bill-categories` had **no `:id`**. The frontend uses `PATCH /admin/billers/:id` and `PUT /admin/bill-categories/:id`.
* `PATCH` and `PUT` were both listed for beneficiaries. The frontend uses **`PUT`** and never sends `PATCH`.
* Forgot-password, bulk "mark notifications read" and "log out all other devices" were missing. They are listed as `new`.

## 2. Conventions

| Topic | Rule |
|---|---|
| Base URL | Set by the frontend env var `NUXT_PUBLIC_API_BASE_URL` (example `https://api.example.com/v1`). Paths below are relative to it. No trailing slash. |
| Format | JSON in and out. The frontend sends `Accept: application/json`. |
| Naming | **snake_case** for every field in requests, responses and error `fields`. |
| Success envelope | `{ "data": <payload> }`. Lists are `{ "data": [ ... ] }`. `204 No Content` / empty body is accepted for actions with nothing to return. A bare body (no `data`) is also tolerated. |
| Money | **Philippine pesos as decimals.** Requests: a string with 2 decimals, e.g. `"1200.50"`. Responses: a number or numeric string (`1200.5` or `"1200.50"`). The frontend converts to integer centavos internally. Amounts are > 0; fees ≥ 0; at most 2 decimals. |
| Dates | Timestamps are ISO 8601 UTC (`2026-11-28T08:30:00.000Z`). Plain dates are `YYYY-MM-DD`. |
| IDs | Opaque strings or numbers. **Customers never see internal IDs**; they see `reference_no` and `account_number`. |
| Ordering | `GET /transactions` and `GET /notifications`: newest first. `GET /accounts`: oldest first (the first account is the "primary"). `GET /sessions`: current session first, then newest first. The frontend does **not** re-sort. |
| Pagination | None yet: list endpoints return everything. (Proposal for later: `page` / `per_page` + `meta`. The History and Dashboard screens would need a small change.) |
| CORS | Allow the frontend origin, methods `GET POST PATCH PUT DELETE OPTIONS`, and request headers `Authorization`, `Content-Type`, `Accept`, `Idempotency-Key`. |
| Language | Error `message` text is shown **to customers as written**, in English. Keep it short and friendly. |

## 3. Authentication

* Protected requests send `Authorization: Bearer <access_token>`.
* `POST /auth/login` and `POST /auth/register` return `{ user, access_token, expires_at }`.
* On page load the frontend calls `GET /me` with the stored token to restore the session. A `401` there ends the session; a network error does **not** (the customer stays signed in while offline).
* **`401` on any protected call** (anything outside `/auth/*`) means "session expired": the frontend clears the session and shows the login page. Do **not** use 401 for "wrong password on a sensitive action": use `422 INVALID_PASSWORD` (see §4).
* **`401` from `/auth/login`** is shown as an error message and does **not** log anyone out.
* The mock stores the token in browser storage ("Remember me" = persistent, otherwise per tab). **For production, the backend team should prefer an httpOnly, secure, same-site refresh cookie with a short-lived access token held in memory.** The frontend would then need `credentials: "include"` and a silent `POST /auth/refresh` on startup (the endpoint is listed but unused today). This is a small, isolated change in `app/stores/session.js` and `services/http.js`.
* Role is `customer` or `admin`. Admin endpoints must return `403 FORBIDDEN` to customers.

## 4. Errors

Every failure should use this envelope:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Please review the highlighted fields.",
    "fields": { "account_reference": "Enter a valid 10-digit account number." }
  }
}
```

* `fields` is optional. Keys are snake_case; the frontend converts them to the camelCase names used by its forms, so **`account_reference` appears under the "Account reference" input**. Values should be strings (if a list is sent, only the first message is shown).
* HTTP status `0` in the frontend means "could not reach the server" and is produced by the frontend itself.

### Codes the frontend reacts to specially
| Where | Status / code | What the frontend does |
|---|---|---|
| Login | `423 ACCOUNT_LOCKED` | Shows `message` plus a "Contact support" link. |
| Login | `403 ACCOUNT_DEACTIVATED` | Shows `message` plus a "Contact support" link. |
| Login | `401 INVALID_CREDENTIALS` | Shows `message`. Use **one** message for unknown user and wrong password. |
| Deposit / withdraw | `422 INVALID_PASSWORD` (`fields.password`) | Shows the message under the password box and keeps the dialog open. |
| Transfer | `422 INVALID_OTP` (`fields.otp`) | Shows the message under the code box and keeps the dialog open. |
| Pay bill | `409 BILLER_UNAVAILABLE` or `404 BILLER_NOT_FOUND` | Shows `message`, refreshes billers and returns to the biller step. |
| Any form | `422/409` with `fields` | Each key is shown under its matching input. |
| Any call | `401` outside `/auth/*` | Session cleared, login page shown. |
| Anything else | any other status | `message` is shown in a banner or toast. |

### Error codes the frontend's mock backend uses (please reuse them)
`INSUFFICIENT_FUNDS` (422, `fields.amount`) · `ACCOUNT_NOT_ACTIVE` (403; 422 when looking up a frozen PALDO account) · `INVALID_AMOUNT` (422) · `SAME_ACCOUNT` (422) · `DUPLICATE_BENEFICIARY` (409, `fields.account_number`) · `GOAL_NOT_ACTIVE` (409) · `CURRENT_SESSION` (422) · `VALIDATION_ERROR` (422, or 409 for taken email/username) · `FORBIDDEN` (403) · `UNAUTHENTICATED` (401) · `*_NOT_FOUND` (404: `ACCOUNT`, `BENEFICIARY`, `BILLER`, `CATEGORY`, `GOAL`, `SESSION`, `TRANSACTION`).

## 5. Endpoint summary (45 used by the frontend, 3 listed but unused)

| Method | Path | Source | Used by UI | Status | Auth | Purpose |
|---|---|---|---|---|---|---|
| POST | `/auth/register` | handoff | yes | PROPOSED | none | Create the customer, a default savings account (balance 0), default settings; returns a session. |
| POST | `/auth/login` | handoff | yes | PROPOSED | none | Sign in with email OR username + password; returns a session. |
| POST | `/auth/logout` | handoff | yes | PROPOSED | token | End the current session (revoke it). |
| POST | `/auth/refresh` | handoff | no | PROPOSED | cookie/token | Not used yet. Reserved for refresh-token flow (see Authentication). |
| POST | `/auth/forgot-password` | new | yes | PROPOSED | none | Send password-reset instructions. Respond the same whether or not the email exists. |
| GET | `/me` | handoff | yes | PROPOSED | token | Current user. Used to restore a session on page load. |
| PATCH | `/me` | handoff | yes | PROPOSED | token | Edit profile (name, email, phone, date of birth, address). Username is NOT editable. |
| POST | `/me/change-password` | handoff | yes | PROPOSED | token | Change password (current + new). |
| GET | `/me/notification-preferences` | handoff | yes | PROPOSED | token | Read notification preferences. |
| PATCH | `/me/notification-preferences` | handoff | yes | PROPOSED | token | Update one or more preferences. |
| GET | `/me/security` | handoff | yes | PROPOSED | token | Read security toggles. |
| PATCH | `/me/security` | handoff | yes | PROPOSED | token | Update one or more security toggles. |
| GET | `/me/settings` | handoff | yes | PROPOSED | token | Read saved app settings (theme, language, balance_hidden). |
| PATCH | `/me/settings` | handoff | yes | PROPOSED | token | Save app settings. |
| GET | `/sessions` | handoff | yes | PROPOSED | token | List the user's login sessions. |
| DELETE | `/sessions/:id` | handoff | yes | PROPOSED | token | Revoke one session (not the current one). |
| DELETE | `/sessions?exclude_current=true` | new | yes | PROPOSED | token | Revoke every other active session. Returns how many. |
| GET | `/accounts` | handoff | yes | PROPOSED | token | The user's accounts, oldest first. |
| GET | `/accounts/:id` | handoff | yes | PROPOSED | token | One account. |
| POST | `/accounts` | handoff | yes | PROPOSED | token | Open a new savings or checking account (balance 0). |
| GET | `/accounts/lookup?account_number=` | handoff | yes | PROPOSED | token | Find a PALDO account by its 16-digit number (for transfers). |
| POST | `/accounts/:id/deposit` | handoff | yes | PROPOSED | token | Deposit. Re-authenticates with the password. |
| POST | `/accounts/:id/withdraw` | handoff | yes | PROPOSED | token | Withdraw. Re-authenticates with the password. |
| GET | `/transactions` | handoff | yes | PROPOSED | token | All of the user's transactions, NEWEST FIRST. |
| GET | `/transactions/:id` | handoff | yes | PROPOSED | token | One transaction (used to open a receipt from a notification). |
| POST | `/transfers` | handoff | yes | PROPOSED | token | Transfer money (internal or other bank). Needs the one-time code. |
| GET | `/beneficiaries` | handoff | yes | PROPOSED | token | Saved recipients. |
| POST | `/beneficiaries` | handoff | yes | PROPOSED | token | Add a beneficiary. |
| PUT | `/beneficiaries/:id` | handoff | yes | PROPOSED | token | Replace a beneficiary's details. |
| PATCH | `/beneficiaries/:id` | handoff | no | PROPOSED | token | Listed in the old prototype route list as well as PUT. The frontend uses PUT only. |
| DELETE | `/beneficiaries/:id` | handoff | yes | PROPOSED | token | Delete a beneficiary. |
| GET | `/bill-categories` | handoff | yes | PROPOSED | token | Bill categories (shared by all customers). |
| GET | `/billers?category_id=` | handoff | yes | PROPOSED | token | Billers, optionally filtered by category. INCLUDE inactive billers (the UI shows them as Unavailable). |
| POST | `/bill-payments` | handoff | yes | PROPOSED | token | Pay a bill. |
| GET | `/savings-goals` | handoff | yes | PROPOSED | token | The user's goals, each with saved_amount. |
| POST | `/savings-goals` | handoff | yes | PROPOSED | token | Create a goal. |
| GET | `/savings-goals/:id` | handoff | no | PROPOSED | token | Not used yet (the list already carries everything). |
| PATCH | `/savings-goals/:id` | handoff | yes | PROPOSED | token | Edit a goal, or cancel it with `{ "status": "cancelled" }`. |
| POST | `/savings-goals/:id/contributions` | handoff | yes | PROPOSED | token | Add money to a goal. |
| GET | `/notifications` | handoff | yes | PROPOSED | token | Notifications, NEWEST FIRST. |
| POST | `/notifications/read` | new | yes | PROPOSED | token | Mark specific notifications read. |
| POST | `/notifications/read-all` | new | yes | PROPOSED | token | Mark all notifications read. |
| GET | `/admin/billers` | handoff | yes | PROPOSED | token + admin | All billers (active and inactive). |
| POST | `/admin/billers` | handoff | yes | PROPOSED | token + admin | Add a biller. |
| PATCH | `/admin/billers/:id` | fixed | yes | PROPOSED | token + admin | Edit a biller, or change only its status with `{ "status": "inactive" }`. |
| GET | `/admin/bill-categories` | handoff | yes | PROPOSED | token + admin | All bill categories. |
| POST | `/admin/bill-categories` | handoff | yes | PROPOSED | token + admin | Add a category. |
| PUT | `/admin/bill-categories/:id` | handoff | yes | PROPOSED | token + admin | Edit a category. |

<!-- idempotency: POST /accounts/:id/deposit, POST /accounts/:id/withdraw, POST /transfers, POST /bill-payments, POST /savings-goals/:id/contributions -->
### Idempotency
These five endpoints send an `Idempotency-Key` header (a UUID created once per attempt):
`POST /accounts/:id/deposit`, `POST /accounts/:id/withdraw`, `POST /transfers`, `POST /bill-payments`, `POST /savings-goals/:id/contributions`.
**Required behaviour:** the same key must return the **same transaction** and must never charge twice (double-click, retry after a timeout). A *new* attempt (including "Retry" after a failed transfer, or "Repeat") always uses a new key.

## 6. Requests and responses

### 6.1 Authentication
**`POST /auth/login`**
<!-- request: POST /auth/login -->
```json
{
  "identity": "ermi",
  "password": "Ermi@2005"
}
```

<!-- response: POST /auth/login adapter=fromApiSession -->
```json
{
  "data": {
    "user": {
      "user_id": 1,
      "full_name": "Ermi Cagadas",
      "email": "ermi@gmail.com",
      "username": "ermi",
      "phone": "+63 917 123 4567",
      "date_of_birth": "2002-04-18",
      "address": "Quezon City, Metro Manila",
      "role": "customer",
      "status": "active",
      "created_at": "2025-06-12T08:00:00.000Z",
      "last_password_change": "2026-09-02T10:30:00.000Z"
    },
    "access_token": "tok-abc",
    "expires_at": "2026-11-28T09:30:00.000Z"
  }
}
```

**`POST /auth/register`** — also creates: one savings account (balance `0`), notification preferences (`email` on, `push` on, `sms` off, alerts on, promotions off), security settings (`two_factor` off, `biometric` off, `login_alerts` on), user settings (theme `light`, language `en`, `balance_hidden` false). Rejects taken email/username with `409` and `fields.email` / `fields.username`.
<!-- request: POST /auth/register -->
```json
{
  "full_name": "Jamie Cruz",
  "email": "jamie@x.com",
  "username": "jamie1",
  "phone": "+63 917",
  "date_of_birth": "2000-01-01",
  "address": null,
  "password": "Str0ng!Pass"
}
```

`address` is `null` when empty. Response: same as login.

**`POST /auth/forgot-password`** (new)
<!-- request: POST /auth/forgot-password -->
```json
{
  "email": "ermi@gmail.com"
}
```

Always answer success (don't reveal whether the email exists). **`POST /auth/logout`**: no body.

### 6.2 Profile, settings, sessions
**`GET /me`** and the user inside login/register. `role` may also be sent as an object `{ "name": "customer" }`.
<!-- response: GET /me adapter=fromApiUser -->
```json
{
  "data": {
    "user_id": 1,
    "full_name": "Ermi Cagadas",
    "email": "ermi@gmail.com",
    "username": "ermi",
    "phone": "+63 917 123 4567",
    "date_of_birth": "2002-04-18",
    "address": "Quezon City, Metro Manila",
    "role": "customer",
    "status": "active",
    "created_at": "2025-06-12T08:00:00.000Z",
    "last_password_change": "2026-09-02T10:30:00.000Z"
  }
}
```

**`PATCH /me`** — returns the updated user. Rejects a taken email with `fields.email`. The username cannot be changed (see §8).
<!-- request: PATCH /me -->
```json
{
  "full_name": "Ermi Cagadas",
  "email": "ermi@gmail.com",
  "phone": "+63 917 123 4567",
  "date_of_birth": "2002-04-18",
  "address": null
}
```

**`POST /me/change-password`** — respond `422 INVALID_PASSWORD` with `fields.current_password` when the current password is wrong, and `fields.new_password` when the new one is weak or equal to the old one. After a change, the **old password must stop working**.
<!-- request: POST /me/change-password -->
```json
{
  "current_password": "Paldo@2026",
  "new_password": "N3w!Passw0rd"
}
```

Response: `{ "data": { "last_password_change": "2026-11-28T08:30:00.000Z" } }`.

**Notification preferences** (`GET`/`PATCH /me/notification-preferences`, partial updates allowed; the response is always the full object)
<!-- response: GET /me/notification-preferences adapter=fromApiNotificationPrefs -->
```json
{
  "data": {
    "email_enabled": true,
    "sms_enabled": false,
    "push_enabled": true,
    "transaction_alerts": true,
    "bill_reminders": true,
    "promotions": false
  }
}
```

<!-- request: PATCH /me/notification-preferences -->
```json
{
  "sms_enabled": true,
  "bill_reminders": false
}
```

**Security settings** (`GET`/`PATCH /me/security`). The toggles are stored but have no effect yet (code-based 2FA and biometrics are not built).
<!-- response: GET /me/security adapter=fromApiSecurity -->
```json
{
  "data": {
    "two_factor": true,
    "biometric": false,
    "login_alerts": true
  }
}
```

<!-- request: PATCH /me/security -->
```json
{
  "biometric": true
}
```

**App settings** (`GET`/`PATCH /me/settings`). Use `null` for "never saved" so the device's own choice is kept. `theme`: `light`|`dark`. `language`: `en`|`fil`.
<!-- response: GET /me/settings adapter=fromApiUserSettings -->
```json
{
  "data": {
    "theme": "dark",
    "language": "fil",
    "balance_hidden": true
  }
}
```

<!-- request: PATCH /me/settings -->
```json
{
  "theme": "dark",
  "language": "fil",
  "balance_hidden": true
}
```

**`GET /sessions`** — `is_current` marks this device. Revoked sessions have `revoked_at`.
<!-- response: GET /sessions adapter=fromApiDeviceSession -->
```json
{
  "data": [
    {
      "session_id": "ses-1",
      "device_name": "Chrome on Windows",
      "ip_address": "112.198.42.17",
      "created_at": "2026-11-28T08:30:00.000Z",
      "expires_at": "2026-12-28T08:30:00.000Z",
      "revoked_at": null,
      "is_current": true
    },
    {
      "session_id": "ses-2",
      "device_name": "Safari on Mac",
      "ip_address": "112.198.42.17",
      "created_at": "2026-11-28T08:30:00.000Z",
      "expires_at": "2026-12-28T08:30:00.000Z",
      "revoked_at": "2026-11-20T08:30:00.000Z",
      "is_current": false
    }
  ]
}
```

`DELETE /sessions/:id` revokes one session (`422 CURRENT_SESSION` if it is the current one). `DELETE /sessions?exclude_current=true` revokes all others and answers `{ "data": { "revoked": 2 } }`.

### 6.3 Accounts
<!-- response: GET /accounts adapter=fromApiAccount -->
```json
{
  "data": [
    {
      "account_id": "acc-1",
      "account_number": "5478123498761234",
      "account_type": "savings",
      "status": "active",
      "balance": "48250.75",
      "updated_at": "2026-11-28T08:30:00.000Z"
    }
  ]
}
```

`status` is `active`, `frozen` or `closed`. `account_type` is `savings` or `checking`. `account_number` is exactly 16 digits.

**`POST /accounts`**
<!-- request: POST /accounts -->
```json
{
  "account_type": "checking"
}
```

**`GET /accounts/lookup?account_number=1024783456001234`** — `404 ACCOUNT_NOT_FOUND` when unknown; `422 ACCOUNT_NOT_ACTIVE` when the account can't receive transfers. Never reveal more than the holder's name.
<!-- response: GET /accounts/lookup adapter=fromApiLookup -->
```json
{
  "data": {
    "account_id": "acc-9",
    "holder_name": "Maria Reyes",
    "bank": "PALDO"
  }
}
```


### 6.4 Transactions
One shape for all types. `type`: `deposit` `withdrawal` `transfer` `bill_payment` `goal_contribution`. `direction`: `credit`|`debit`. `status`: `completed` `pending` `failed` `reversed`. A type-specific **subtype object** is added for transfers, bill payments and goal contributions (deposits and withdrawals have none). `reference_no` is unique and at most 30 characters. `balance_after` is the account balance right after this transaction (unchanged for a failed one).

Transfer:
<!-- response: GET /transactions/:id adapter=fromApiTransaction -->
```json
{
  "data": {
    "transaction_id": "txn-101",
    "reference_no": "PLD-20261128-0025",
    "description": "Juan Dela Cruz",
    "type": "transfer",
    "direction": "debit",
    "amount": "1200.00",
    "fee": "15.00",
    "balance_after": "47035.75",
    "status": "completed",
    "created_at": "2026-11-28T08:30:00.000Z",
    "updated_at": "2026-11-28T08:30:00.000Z",
    "account_id": "acc-1",
    "transfer": {
      "recipient_name": "Juan Dela Cruz",
      "recipient_account": "5021783400019843",
      "recipient_bank": "BPI",
      "recipient_account_id": null,
      "note": "Shared expenses"
    }
  }
}
```

Deposit (no subtype):
<!-- response: GET /transactions/:id adapter=fromApiTransaction -->
```json
{
  "data": {
    "transaction_id": "txn-102",
    "reference_no": "PLD-20261128-0026",
    "description": "Allowance deposit",
    "type": "deposit",
    "direction": "credit",
    "amount": "2500.50",
    "fee": "0.00",
    "balance_after": "50751.25",
    "status": "completed",
    "created_at": "2026-11-28T08:30:00.000Z",
    "updated_at": "2026-11-28T08:30:00.000Z",
    "account_id": "acc-1"
  }
}
```

Bill payment:
<!-- response: GET /transactions/:id adapter=fromApiTransaction -->
```json
{
  "data": {
    "transaction_id": "txn-104",
    "reference_no": "PLD-20261128-0028",
    "description": "Metro Power & Light",
    "type": "bill_payment",
    "direction": "debit",
    "amount": "2380.00",
    "fee": "0.00",
    "balance_after": "47371.25",
    "status": "completed",
    "created_at": "2026-11-28T08:30:00.000Z",
    "updated_at": "2026-11-28T08:30:00.000Z",
    "account_id": "acc-1",
    "bill_payment": {
      "biller_name": "Metro Power & Light",
      "category_name": "Electricity",
      "account_reference": "8234500123"
    }
  }
}
```

Goal contribution:
<!-- response: GET /transactions/:id adapter=fromApiTransaction -->
```json
{
  "data": {
    "transaction_id": "txn-105",
    "reference_no": "PLD-20261128-0029",
    "description": "Laptop Fund",
    "type": "goal_contribution",
    "direction": "debit",
    "amount": "500.00",
    "fee": "0.00",
    "balance_after": "46871.25",
    "status": "completed",
    "created_at": "2026-11-28T08:30:00.000Z",
    "updated_at": "2026-11-28T08:30:00.000Z",
    "account_id": "acc-1",
    "goal_contribution": {
      "goal_name": "Laptop Fund",
      "goal_id": "goal-1"
    }
  }
}
```

`GET /transactions` returns an array of these, **newest first**. Money-movement endpoints (§6.5–6.8) return `{ "data": { "transaction": { ... } } }` (the object above, wrapped in `transaction`); returning the bare object is also accepted.

### 6.5 Deposit and withdraw
Both must verify `password` (re-authentication) before moving money, using `422 INVALID_PASSWORD`. Sent with an `Idempotency-Key` header.
`method` is `bank`, `card` or `cash`; `funding_detail` is the bank name or the last 4 card digits (informational: the ERD stores deposits as a transactions row only).
**`POST /accounts/:id/deposit`**
<!-- request: POST /accounts/:id/deposit header:Idempotency-Key -->
```json
{
  "amount": "2500.50",
  "description": "Allowance deposit",
  "method": "bank",
  "funding_detail": "BPI",
  "password": "Paldo@2026"
}
```

<!-- response: POST /accounts/:id/deposit adapter=fromApiTransaction -->
```json
{
  "data": {
    "transaction": {
      "transaction_id": "txn-102",
      "reference_no": "PLD-20261128-0026",
      "description": "Allowance deposit",
      "type": "deposit",
      "direction": "credit",
      "amount": "2500.50",
      "fee": "0.00",
      "balance_after": "50751.25",
      "status": "completed",
      "created_at": "2026-11-28T08:30:00.000Z",
      "updated_at": "2026-11-28T08:30:00.000Z",
      "account_id": "acc-1"
    }
  }
}
```

**`POST /accounts/:id/withdraw`** (fee currently ₱0.00)
<!-- request: POST /accounts/:id/withdraw header:Idempotency-Key -->
```json
{
  "amount": "1000.00",
  "description": "Cash withdrawal",
  "password": "Paldo@2026"
}
```


### 6.6 Transfers
Sent with an `Idempotency-Key` header. `recipient_account_id` is set for PALDO accounts. The frontend shows these fees *before* confirming and expects the server to apply the same: **PALDO to PALDO ₱0.00, other banks ₱15.00**. A declined transfer is **recorded** with `status: "failed"` and nothing is deducted. A completed internal transfer must also credit the receiving account.
`otp` is the 6-digit code; how it is issued (for example `POST /transfers/otp`) is **still to be agreed**.
<!-- request: POST /transfers header:Idempotency-Key -->
```json
{
  "source_account_id": "acc-1",
  "recipient_name": "Juan Dela Cruz",
  "recipient_account": "5021783400019843",
  "recipient_bank": "BPI",
  "recipient_account_id": null,
  "amount": "1200.00",
  "note": "Shared expenses",
  "otp": "123456"
}
```


### 6.7 Beneficiaries
<!-- response: GET /beneficiaries adapter=fromApiBeneficiary -->
```json
{
  "data": [
    {
      "beneficiary_id": "ben-1",
      "name": "Juan Dela Cruz",
      "nickname": "Roommate",
      "account_number": "5021783400019843",
      "bank_name": "BPI",
      "account_id": null
    }
  ]
}
```

<!-- request: POST /beneficiaries -->
```json
{
  "name": "Juan Dela Cruz",
  "nickname": "Roommate",
  "account_number": "5021783400019843",
  "bank_name": "BPI"
}
```

`PUT /beneficiaries/:id` replaces the beneficiary:
<!-- request: PUT /beneficiaries/:id -->
```json
{
  "name": "Juan Dela Cruz",
  "nickname": "Flatmate",
  "account_number": "5021783400019843",
  "bank_name": "BPI"
}
```
 `account_number` is 8–16 digits (exactly 16 when `bank_name` is PALDO). A duplicate bank + account for the same user is `409 DUPLICATE_BENEFICIARY` with `fields.account_number`.

### 6.8 Bills
Categories and billers are **shared by all customers** and managed by admins.
<!-- response: GET /bill-categories adapter=fromApiCategory -->
```json
{
  "data": [
    {
      "category_id": "cat-1",
      "name": "Electricity",
      "icon": "⚡"
    }
  ]
}
```

`reference_pattern` is a regular-expression source string (JavaScript syntax) that the frontend tests the customer's reference against; amounts are limits for one payment.
<!-- response: GET /billers adapter=fromApiBiller -->
```json
{
  "data": [
    {
      "biller_id": "bil-1",
      "category_id": "cat-1",
      "category_name": "Electricity",
      "name": "Metro Power & Light",
      "reference_label": "10-digit account number",
      "reference_pattern": "^\\d{10}$",
      "min_amount": "100.00",
      "max_amount": "50000.00",
      "status": "active"
    }
  ]
}
```

**`POST /bill-payments`** (Idempotency-Key header). The server must re-check biller status, the pattern and the amount range (`422` with `fields.account_reference` / `fields.amount`).
<!-- request: POST /bill-payments header:Idempotency-Key -->
```json
{
  "biller_id": "bil-1",
  "account_id": "acc-1",
  "account_reference": "8234500123",
  "amount": "2380.00"
}
```


### 6.9 Savings goals
`saved_amount` = the sum of this goal's **completed** `goal_contribution` transactions. The frontend treats a goal as **completed when `saved_amount >= target_amount`** and not cancelled, and shows a celebration when a contribution makes that happen. `status` values the frontend expects from the server: `active` or `cancelled` (it also accepts `completed`).
<!-- response: GET /savings-goals adapter=fromApiGoal -->
```json
{
  "data": [
    {
      "goal_id": "goal-1",
      "name": "Laptop Fund",
      "account_id": "acc-1",
      "target_amount": "40000.00",
      "saved_amount": "2200.00",
      "target_date": "2027-06-30",
      "icon_color": "red",
      "status": "active"
    }
  ]
}
```

<!-- request: POST /savings-goals -->
```json
{
  "name": "Laptop Fund",
  "account_id": "acc-1",
  "target_amount": "40000.00",
  "target_date": "2027-06-30",
  "icon_color": "red"
}
```

`PATCH /savings-goals/:id` edits a goal:
<!-- request: PATCH /savings-goals/:id -->
```json
{
  "name": "Laptop Fund",
  "account_id": "acc-1",
  "target_amount": "40000.00",
  "target_date": "2027-06-30",
  "icon_color": "red"
}
```

To cancel (history is kept; money already contributed is **not** returned automatically):
```json
{
  "status": "cancelled"
}
```

**`POST /savings-goals/:id/contributions`** (Idempotency-Key header). Reject with `409 GOAL_NOT_ACTIVE` when the goal is cancelled or already completed.
<!-- request: POST /savings-goals/:id/contributions header:Idempotency-Key -->
```json
{
  "account_id": "acc-1",
  "amount": "500.00"
}
```


### 6.10 Notifications
Derived from transactions, bill reminders and security events. `transaction_id` (optional) lets the frontend open that transaction's receipt when tapped. `link` (optional) is an in-app path.
<!-- response: GET /notifications adapter=fromApiNotification -->
```json
{
  "data": [
    {
      "notification_id": "n-1",
      "title": "Transaction completed",
      "description": "Juan Dela Cruz · ₱1,200.00",
      "icon": "check",
      "created_at": "2026-11-28T08:30:00.000Z",
      "is_read": false,
      "transaction_id": "txn-101"
    }
  ]
}
```

<!-- request: POST /notifications/read -->
```json
{
  "ids": [
    "n-1",
    "n-2"
  ]
}
```

`POST /notifications/read-all` has no body.

### 6.11 Admin (role `admin` only)
`GET /admin/billers` and `GET /admin/bill-categories` return the same shapes as §6.8.
<!-- request: POST /admin/billers -->
```json
{
  "category_id": "cat-1",
  "name": "Metro Power & Light",
  "reference_label": "10-digit account number",
  "reference_pattern": "^\\d{10}$",
  "min_amount": "100.00",
  "max_amount": "50000.00",
  "status": "active"
}
```

`PATCH /admin/billers/:id` edits a biller:
<!-- request: PATCH /admin/billers/:id -->
```json
{
  "category_id": "cat-1",
  "name": "Metro Power & Light",
  "reference_label": "10-digit account number",
  "reference_pattern": "^\\d{10}$",
  "min_amount": "100.00",
  "max_amount": "50000.00",
  "status": "active"
}
```

or changes only its status:
```json
{
  "status": "inactive"
}
```

Rules: biller name unique **within its category**; `reference_pattern` must be a valid regular expression; `min_amount` ≥ 0 and ≤ `max_amount`; `status` is `active` or `inactive`. Deactivating a biller must make it unpayable immediately (`409 BILLER_UNAVAILABLE`).
<!-- request: POST /admin/bill-categories -->
```json
{
  "name": "Electricity",
  "icon": "⚡"
}
```

`PUT /admin/bill-categories/:id` edits a category:
<!-- request: PUT /admin/bill-categories/:id -->
```json
{
  "name": "Power",
  "icon": "⚡"
}
```

Category names are unique (case-insensitive). The `icon` is one of: `⚡ ◉ ⌁ ▣ ₱`.

## 7. Rules the frontend assumes the backend enforces

**Money and consistency**
1. A balance change, `accounts.updated_at` and the new `transactions` row happen in **one database transaction**; `transactions.updated_at` changes whenever the status changes.
2. Deposits and withdrawals create a `transactions` row only. Transfers add a `transfers` row, bill payments a `bill_payments` row, goal contributions a `goal_contributions` row.
3. Debits (including fees) cannot exceed the balance (`422 INSUFFICIENT_FUNDS`, `fields.amount`). Frozen and closed accounts cannot send or receive (`403 ACCOUNT_NOT_ACTIVE`).
4. Never move money for a request that fails password or one-time-code checks.
5. Transfers to the same account number are rejected (`422 SAME_ACCOUNT`).

**Validation to repeat on the server** (the frontend checks these first, but the server is the authority)

| Field | Rule |
|---|---|
| `account_number` | exactly 16 digits (beneficiaries: 8–16 digits) |
| `reference_no` | unique, max 30 chars |
| `note`, `description` | max 100 chars (description required for deposit/withdraw) |
| `username` | 4–20 letters/digits at registration (max 50 in the ERD); **cannot be changed** |
| `email` | valid, max 150, unique (case-insensitive) |
| `full_name` | required, max 100 |
| `phone` | required at registration, max 20 |
| `date_of_birth` | the customer must be at least 18 |
| password | at least 8 chars with upper-case, lower-case, a digit and a symbol |
| `amount` | greater than 0, max 2 decimals |
| goal | name 1–60 chars; `target_date` after today; `target_amount` > 0 |
| biller | `min_amount` ≥ 0, `max_amount` ≥ `min_amount`, `max_amount` > 0 |

**Other behaviour**
* Locked or deactivated users can't sign in (`423` / `403`), even with the right password. Check credentials **first**, then status, so account status isn't revealed to someone guessing.
* Logging out revokes the session. Changing a password should end other sessions (the frontend does not require it).
* Notification "unread" is per user. New transactions should produce a "Transaction completed" / "Transaction failed" notification.

## 8. Not built, on purpose, and open questions

| Item | Status |
|---|---|
| **Changing the username** | **Not built.** The username is read-only in Profile. If the backend ever allows it, it should keep a permanent internal user ID (data is keyed by ID, never by username) and return the updated user from `PATCH /me`. The frontend would then make the field editable. |
| One-time code issuance for transfers | Needs an agreed endpoint (e.g. `POST /transfers/otp`). |
| Two-factor / biometric login | Toggles are saved but not enforced. |
| Push / SMS / email delivery | Preferences are saved only. |
| Pagination for transactions and notifications | Not used yet. |
| Refresh-token / httpOnly cookie flow | Recommended for production (§3). |
| Lockout policy (attempts, duration) | Backend decision. |

## Keeping this contract honest
`npm run test:logic` runs `tests/api-contract.test.mjs`, which (1) runs every real service against a fake backend that speaks this contract, (2) checks that **every request example above equals what the code sends**, (3) passes **every response example through the frontend's real parsing code**, (4) fails if an endpoint the frontend calls is missing from §5 or vice versa, and (5) checks the idempotency list. If you change a request or response shape in the code, update this file in the same change or the test will fail.
