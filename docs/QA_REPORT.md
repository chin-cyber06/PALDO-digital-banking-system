# PALDO Frontend: QA Report and Test Checklist (v1.2.0)

## 1. Automated verification (all passing)

Run with `npm run test:logic` (needs only Node; no install). **742 assertions** execute in total (counted at runtime, not by reading the code).

| Suite | What it proves | Assertions run |
|---|---|---|
| `api-contract` | All 45 real-API calls send exactly the documented requests; responses become the right frontend models; error handling; idempotency headers; **the contract document matches the code** | 336 |
| `auth` | Only listed users can log in; one generic failure message; locked/deactivated only revealed after a correct password; no credentials leak into the session; registered passwords are stored hashed | 21 |
| `money-movement` | Deposits, withdrawals, transfers: balances, fees, declined transfers, wrong password/code, frozen accounts, double-submit safety, own-account transfers, beneficiaries, new-user isolation | 65 |
| `bills-goals` | Biller rules, shared catalogue, goal create/edit/contribute/auto-complete/cancel, error cases | 55 |
| `settings-admin` | Profile edit, password change replaces the credential, saved settings, sessions, sample-data reset, admin permissions and rules, customers seeing admin changes | 86 |
| `helpers` | Bill-form validation, goal dates and progress, amount formatting | 31 |
| `i18n` | English and Filipino dictionaries match key for key and placeholder for placeholder; admin helpers | 131 |
| `receipts` | Receipt contents (no balance, masked recipient), all transaction types | 17 |

**The tests were themselves tested.** I broke the code on purpose in 7 places (a renamed request field, money converted wrongly, the idempotency header removed, a failed login treated as an expired session, error-field keys not converted, a fee not converted, a filter dropped) and tampered with the contract document in 5 ways. **All 12 were caught.**

**Static analysis of all 170 source files (clean):** syntax of every script; every import resolves; every named import exists in its module; every component used exists; **every prop, event and slot passed to a component is declared by it**; no required prop missing; every icon name exists; template tags balanced; every CSS class used in a template is defined; every translation key used exists; no component or page reaches the API except through a store; no app code imports mock code.

### Problems found and fixed during this phase
| Problem | Fix |
|---|---|
| Backend field errors (`account_reference`) would never appear under the form fields, because forms read camelCase names | `services/http.js` now converts keys; covered by the contract test |
| Forgot-password dialog called the API directly (broke the "stores only" rule) | Now goes through the session store |
| `/design` page imported mock code and had a "Reset demo data" button that would misbehave with a real backend | Removed |
| Dead code: unused placeholder component, 5 unused constants, 3 unused helpers, 2 unused CSS rule groups, an unused env variable | Removed |
| *My own mistake:* a cleanup script truncated `components.css` to empty | Caught by the CSS-class cross-check; restored byte-for-byte from the previous package and confirmed by a file-by-file diff |

## 2. How to re-run everything
```bash
npm run test:logic                     # all suites
npm run test:logic -- api-contract     # one suite (name filter)
```

## 3. Known limitations (honest list)
* Not yet run in a real browser or built (see the box at the top).
* Translations: English and Filipino cover navigation, the account menu, the dashboard greeting and Settings only; other screens and all validation messages are English. The Filipino text needs a native-speaker review.
* Two-factor and biometric toggles are saved but have no effect (needs backend support).
* The mock "devices" in Sessions are sample data; revoking them only changes the list.
* Username cannot be changed (by decision; see the contract, section 8).
* The mock one-time code is fixed (`123456`) and the sample users have plain-text passwords. Both exist only for the demo.
* History and Dashboard load every transaction (no pagination yet).
* PNG receipt drawing, the phone share sheet and clipboard copy depend on the browser and need checking on a real phone.

## 4. Manual QA checklist (run after your first build)
Use three widths: **390 px** (phone), **768 px** (tablet), **1440 px** (desktop). Tick each item.

### 4.1 Start-up, shell and navigation
- [ ] Splash plays about 5 s (tap skips) and does not replay in the same tab; then the login page.
- [ ] Logged out, opening `/bills` redirects to login; after login you land on Bills.
- [ ] Desktop: sidebar, collapse button, top bar, avatar menu (Esc and outside click close it).
- [ ] Phone/tablet: no sidebar; floating tab bar with raised **Transfer**; notifications open full screen on phone.
- [ ] `/nope` shows the 404 page; as Ermi, `/admin` shows the 403 page.
- [ ] Offline (DevTools → Network → Offline): banner appears; Transfer, Bills and Savings navigation is disabled; Deposit/Withdraw/Transfer buttons are disabled; Retry recovers when back online.
- [ ] Theme toggle (top bar): light/dark switches instantly, icon changes sun/moon, survives refresh with no light flash.
- [ ] Keyboard only: Tab reaches every control, focus ring is visible, dialogs trap focus and Esc closes them, focus returns to the button that opened them.
- [ ] `?state=loading`, `?state=empty`, `?state=error`, `?state=success`, `?state=disabled` on any page URL show that state.

### 4.2 Authentication
- [ ] Empty or invalid input shows messages under each field. Wrong password and unknown user show the **same** message.
- [ ] `locked@paldo.app` / `Locked@2026` and `deactivated@paldo.app` / `Deact@2026` show the banner with **Contact support**.
- [ ] **Remember me** ON survives closing and reopening the tab; OFF does not.
- [ ] Forgot password: invalid email errors; valid email shows "Check your email".
- [ ] Register: all problems reported at once; weak password / mismatch / under 18 / terms; taken email and username rejected; success lands on a dashboard with **zero** balance and the "Make your first deposit" card.
- [ ] Log out (avatar menu or Settings) asks to confirm, returns to login, and `/` is protected again.

### 4.3 Dashboard, Accounts, History
- [ ] Greeting uses today's date and time of day. Total available for Ermi = **₱60,730.75** (frozen account excluded).
- [ ] All / Savings / Checking tabs change the balance card; copy button copies a single account number; eye button hides **every** amount app-wide and survives refresh.
- [ ] Spending card: 7D vs 30D change the donut and legend; failed/pending/reversed transactions are not counted.
- [ ] Quick actions navigate; they dim while offline.
- [ ] Recent transactions open the **receipt drawer** (correct account, details by type, masked recipient account, Copy reference, Esc/backdrop closes; bottom sheet on phone).
- [ ] Accounts: pick an account; transactions / goals / details tabs; a frozen account disables Deposit/Withdraw/Transfer and shows a lock message; **Open new account** adds a zero-balance account.
- [ ] History: search by description and reference, type pills, status select, **Clear filters**, skeleton on filter change, "Show more" after 15 rows, empty state.

### 4.4 Money movement
- [ ] **Deposit**: first active account preselected; frozen ones disabled; bank/card show the extra field; letters are filtered from Amount and only 2 decimals allowed; errors show together under their fields.
- [ ] Confirm asks for the password: wrong password stays inline and moves nothing; correct password shows the receipt; balance, History and the bell update.
- [ ] **Withdraw**: more than the balance is blocked with a clear message.
- [ ] Receipt: **Download** saves a PNG; **Share** opens the phone share sheet (desktop: copies the details); **Repeat** returns to Review; the file contains no balance.
- [ ] **Transfer**: saved beneficiary (search works), another PALDO account (`1024783456001234` finds Maria Reyes; unknown number says not found), other bank (fields validated; "PALDO" as the bank is rejected).
- [ ] Fee ₱0.00 to PALDO, ₱15.00 to other banks; the `+ ₱500` chips **add** to the amount; over-balance blocked.
- [ ] Wrong one-time code shows an error inside the dialog; `123456` completes. Amount **₱13,000.00** (or an account ending `0000`) gives a *failed* receipt saying no money was deducted; **Retry** goes back to Amount and creates a **new** reference.
- [ ] Double-clicking Confirm creates exactly **one** transaction.
- [ ] **Beneficiaries**: add, edit, delete (with confirmation), duplicate rejected, search, **Send money** opens Transfer with the recipient chosen.

### 4.5 Bills and Savings goals
- [ ] Categories and billers come from the catalogue; **QuickLoad** shows Unavailable and cannot be chosen.
- [ ] Details step shows the biller's own reference label and amount range; wrong format and out-of-range amounts error under the field. Test: Metro `8234500123` (₱100–₱50,000), TeleGo `09171234567`.
- [ ] Payment gives a receipt; the Bills breakdown and "Recent bill payments" update; a recent payment opens its receipt.
- [ ] Goals: summary card, three sample goals, progress bars; **Create** (date must be after today), **Edit**, **Add money** (frozen accounts disabled; "Add the full amount" shortcut).
- [ ] Reaching the target shows the **celebration**, the goal becomes Completed and its button becomes "View celebration". **Cancel goal** asks first; history stays.
- [ ] Dashboard "Add to Goal" opens the Add money dialog.

### 4.6 Settings
- [ ] Profile: Save disabled until a change; errors under fields; `sofia@gmail.com` as email says "Email already taken"; the top-bar name changes only after Save; username is read-only.
- [ ] Change password: wrong current, weak new, mismatch and "same as current" all error; after success the **old** password fails at the next login and the new one works.
- [ ] Notification and Security toggles save with a toast and persist after refresh.
- [ ] Sessions: "This device" badge, no revoke button on it; **Log out this device** and **Log out all other devices** ask first; revoked ones show a badge.
- [ ] Preferences: Light/Dark; Hide balance; **Filipino** translates the navigation, avatar menu, dashboard greeting and Settings; switching back restores English.
- [ ] **Reset sample data** (Ermi) restores the starting balances and history and keeps you signed in.
- [ ] Phone: Profile shows a list of sections; picking one shows it with a Back button; Log out at the bottom of the list.

### 4.7 Admin (`sofia` / `Sofia@2026`)
- [ ] Dashboard counts; Billers table with Edit and Activate/Deactivate (with confirmation).
- [ ] Add biller validates name, pattern (try the "Try a reference" box), min/max; duplicate names rejected; **Categories** add/edit with unique names.
- [ ] As Ermi, a biller the admin deactivated cannot be chosen, and a new category appears on the Bills page.

### 4.8 Build and release
- [ ] `npm run build` finishes with no errors; `npm run preview` works.
- [ ] After deploying: refresh on a deep link keeps you on the page; no red errors in the browser console.
