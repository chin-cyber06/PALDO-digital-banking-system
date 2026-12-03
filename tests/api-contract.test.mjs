// Runs every REAL service (mocks off) against a fake backend that speaks the PROPOSED contract.
// It proves: the exact requests the frontend sends, how responses become frontend models,
// and how errors are understood. docs/API_INTEGRATION_CONTRACT.md is checked against this
// behaviour at the bottom of the file, so the document cannot drift from the code.
import assert from "node:assert/strict"
import { readFileSync, writeFileSync, existsSync } from "node:fs"
import { fileURLToPath } from "node:url"
const ROOT = process.env.PALDO_TEST_ROOT
if (!ROOT) throw new Error("Run this through `npm run test:logic` (it sets PALDO_TEST_ROOT).")

const { services, configureServices } = await import(`${ROOT}/services/index.js`)
const { configureHttp } = await import(`${ROOT}/services/http.js`)
const { ApiError } = await import(`${ROOT}/shared/errors.js`)
configureServices({ useMocks: false })

// ---------------------------------------------------------------- fixtures (snake_case, PHP decimals)
const T0 = "2026-11-28T08:30:00.000Z"
const F = {}
F.user = { user_id: 1, full_name: "Ermi Cagadas", email: "ermi@gmail.com", username: "ermi", phone: "+63 917 123 4567", date_of_birth: "2005-07-06", address: "Taglatawan, Bayugan City", role: "customer", status: "active", created_at: "2025-06-12T08:00:00.000Z", last_password_change: "2026-09-02T10:30:00.000Z" }
F.authSession = { user: F.user, access_token: "tok-abc", expires_at: "2026-11-28T09:30:00.000Z" }
F.account = { account_id: "acc-1", account_number: "5478123498761234", account_type: "savings", status: "active", balance: "48250.75", updated_at: T0 }
F.lookup = { account_id: "acc-9", holder_name: "Maria Reyes", bank: "PALDO" }
const tx = (over) => ({ transaction_id: "txn-101", reference_no: "PLD-20261128-0025", description: "Juan Dela Cruz", type: "transfer", direction: "debit", amount: "1200.00", fee: "15.00", balance_after: "47035.75", status: "completed", created_at: T0, updated_at: T0, account_id: "acc-1", ...over })
F.txTransfer = tx({ transfer: { recipient_name: "Juan Dela Cruz", recipient_account: "5021783400019843", recipient_bank: "BPI", recipient_account_id: null, note: "Shared expenses" } })
F.txDeposit = tx({ transaction_id: "txn-102", reference_no: "PLD-20261128-0026", description: "Allowance deposit", type: "deposit", direction: "credit", amount: "2500.50", fee: "0.00", balance_after: "50751.25" })
F.txWithdrawal = tx({ transaction_id: "txn-103", reference_no: "PLD-20261128-0027", description: "Cash withdrawal", type: "withdrawal", amount: "1000.00", fee: "0.00", balance_after: "49751.25" })
F.txBill = tx({ transaction_id: "txn-104", reference_no: "PLD-20261128-0028", description: "Metro Power & Light", type: "bill_payment", amount: "2380.00", fee: "0.00", balance_after: "47371.25", bill_payment: { biller_name: "Metro Power & Light", category_name: "Electricity", account_reference: "8234500123" } })
F.txGoal = tx({ transaction_id: "txn-105", reference_no: "PLD-20261128-0029", description: "Laptop Fund", type: "goal_contribution", amount: "500.00", fee: "0.00", balance_after: "46871.25", goal_contribution: { goal_name: "Laptop Fund", goal_id: "goal-1" } })
F.beneficiary = { beneficiary_id: "ben-1", name: "Juan Dela Cruz", nickname: "Roommate", account_number: "5021783400019843", bank_name: "BPI", account_id: null }
F.category = { category_id: "cat-1", name: "Electricity", icon: "⚡" }
F.biller = { biller_id: "bil-1", category_id: "cat-1", category_name: "Electricity", name: "Metro Power & Light", reference_label: "10-digit account number", reference_pattern: "^\\d{10}$", min_amount: "100.00", max_amount: "50000.00", status: "active" }
F.goal = { goal_id: "goal-1", name: "Laptop Fund", account_id: "acc-1", target_amount: "40000.00", saved_amount: "2200.00", target_date: "2027-06-30", icon_color: "red", status: "active" }
F.notification = { notification_id: "n-1", title: "Transaction completed", description: "Juan Dela Cruz · ₱1,200.00", icon: "check", created_at: T0, is_read: false, transaction_id: "txn-101" }
F.notificationPrefs = { email_enabled: true, sms_enabled: false, push_enabled: true, transaction_alerts: true, bill_reminders: true, promotions: false }
F.security = { two_factor: true, biometric: false, login_alerts: true }
F.userSettings = { theme: "dark", language: "fil", balance_hidden: true }
F.deviceSession = { session_id: "ses-1", device_name: "Chrome on Windows", ip_address: "112.198.42.17", created_at: T0, expires_at: "2026-12-28T08:30:00.000Z", revoked_at: null, is_current: true }
F.deviceSessionRevoked = { ...F.deviceSession, session_id: "ses-2", device_name: "Safari on Mac", revoked_at: "2026-11-20T08:30:00.000Z", is_current: false }

// ---------------------------------------------------------------- fake backend
const routes = [
  ["POST", "/auth/login", () => F.authSession],
  ["POST", "/auth/register", () => F.authSession],
  ["POST", "/auth/logout", () => null],
  ["POST", "/auth/forgot-password", () => null],
  ["GET", "/me", () => F.user],
  ["PATCH", "/me", () => ({ ...F.user, full_name: "Ermi Cagadas" })],
  ["POST", "/me/change-password", () => ({ last_password_change: T0 })],
  ["GET", "/me/notification-preferences", () => F.notificationPrefs],
  ["PATCH", "/me/notification-preferences", () => ({ ...F.notificationPrefs, sms_enabled: true })],
  ["GET", "/me/security", () => F.security],
  ["PATCH", "/me/security", () => ({ ...F.security, biometric: true })],
  ["GET", "/me/settings", () => F.userSettings],
  ["PATCH", "/me/settings", () => F.userSettings],
  ["GET", "/accounts", () => [F.account]],
  ["GET", "/accounts/lookup", () => F.lookup],
  ["GET", "/accounts/:id", () => F.account],
  ["POST", "/accounts", () => ({ ...F.account, account_id: "acc-2", account_type: "checking", balance: "0.00" })],
  ["POST", "/accounts/:id/deposit", () => ({ transaction: F.txDeposit })],
  ["POST", "/accounts/:id/withdraw", () => ({ transaction: F.txWithdrawal })],
  ["GET", "/transactions", () => [F.txTransfer, F.txDeposit, F.txBill, F.txGoal]],
  ["GET", "/transactions/:id", () => F.txTransfer],
  ["POST", "/transfers", () => ({ transaction: F.txTransfer })],
  ["GET", "/beneficiaries", () => [F.beneficiary]],
  ["POST", "/beneficiaries", () => F.beneficiary],
  ["PUT", "/beneficiaries/:id", () => ({ ...F.beneficiary, nickname: "Flatmate" })],
  ["DELETE", "/beneficiaries/:id", () => null],
  ["GET", "/bill-categories", () => [F.category]],
  ["GET", "/billers", () => [F.biller]],
  ["POST", "/bill-payments", () => ({ transaction: F.txBill })],
  ["GET", "/savings-goals", () => [F.goal]],
  ["POST", "/savings-goals", () => F.goal],
  ["PATCH", "/savings-goals/:id", () => F.goal],
  ["POST", "/savings-goals/:id/contributions", () => ({ transaction: F.txGoal })],
  ["GET", "/notifications", () => [F.notification]],
  ["POST", "/notifications/read", () => null],
  ["POST", "/notifications/read-all", () => null],
  ["GET", "/sessions", () => [F.deviceSession, F.deviceSessionRevoked]],
  ["DELETE", "/sessions/:id", () => null],
  ["DELETE", "/sessions", () => ({ revoked: 2 })],
  ["GET", "/admin/billers", () => [F.biller]],
  ["POST", "/admin/billers", () => F.biller],
  ["PATCH", "/admin/billers/:id", () => F.biller],
  ["GET", "/admin/bill-categories", () => [F.category]],
  ["POST", "/admin/bill-categories", () => F.category],
  ["PUT", "/admin/bill-categories/:id", () => F.category],
]
const toRegex = (template) => new RegExp("^" + template.replace(/:[a-z]+/g, "[^/]+") + "$")
const matchRoute = (method, path) => {
  // longest, most specific first so /accounts/lookup wins over /accounts/:id
  const candidates = routes.filter(([m, t]) => m === method && toRegex(t).test(path))
  return candidates.sort((a, b) => b[1].split(":").length * -1 - (a[1].split(":").length * -1))[0]
}

let last
let unauthorized = 0
let failWith = null
globalThis.$fetch = async (path, options = {}) => {
  last = { method: options.method ?? "GET", path, baseURL: options.baseURL, query: options.query, body: options.body, headers: options.headers }
  if (failWith) throw failWith
  const route = matchRoute(last.method, path)
  if (!route) throw Object.assign(new Error("no such route"), { response: { status: 404 }, data: { error: { code: "NOT_FOUND", message: `No route ${last.method} ${path}` } } })
  const data = route[2]()
  last.response = data
  return data === null ? undefined : { data }
}
configureHttp({ baseURL: "https://api.paldo.test/v1", getToken: () => "tok-abc", onUnauthorized: () => { unauthorized++ } })

const captured = {}
const call = async (key, run) => {
  const result = await run()
  captured[key] = { ...last }
  return result
}
const KEY = "key-0001"
const eq = assert.deepEqual

// ---------------------------------------------------------------- auth
let r = await call("POST /auth/login", () => services.auth.login({ identity: "ermi", password: "Ermi@2005" }))
eq(captured["POST /auth/login"].body, { identity: "ermi", password: "Ermi@2005" })
assert.equal(r.accessToken, "tok-abc"); assert.equal(r.user.userId, 1); assert.equal(r.user.fullName, "Ermi Cagadas"); assert.equal(r.user.role, "customer")
assert.equal(captured["POST /auth/login"].baseURL, "https://api.paldo.test/v1")
r = await call("POST /auth/register", () => services.auth.register({ fullName: "Jamie Cruz", email: "jamie@x.com", username: "jamie1", phone: "+63 917", dateOfBirth: "2000-01-01", address: "", password: "Str0ng!Pass" }))
eq(captured["POST /auth/register"].body, { full_name: "Jamie Cruz", email: "jamie@x.com", username: "jamie1", phone: "+63 917", date_of_birth: "2000-01-01", address: null, password: "Str0ng!Pass" })
await call("POST /auth/logout", () => services.auth.logout())
await call("POST /auth/forgot-password", () => services.auth.forgotPassword("ermi@gmail.com"))
eq(captured["POST /auth/forgot-password"].body, { email: "ermi@gmail.com" })
r = await call("GET /me", () => services.auth.me("ignored"))
assert.equal(r.dateOfBirth, "2002-04-18"); assert.equal(r.lastPasswordChange, "2026-09-02T10:30:00.000Z")

// every protected call carries the bearer token
assert.equal(captured["GET /me"].headers.Authorization, "Bearer tok-abc"); assert.equal(captured["GET /me"].headers.Accept, "application/json")

// ---------------------------------------------------------------- profile + settings + sessions
r = await call("PATCH /me", () => services.profile.update({ fullName: "Ermi Cagadas", email: "ermi@gmail.com", phone: "+63 917 123 4567", dateOfBirth: "2005-07-06", address: "Taglatawan, Bayugan City" }))
eq(captured["PATCH /me"].body, { full_name: "Ermi Cagadas", email: "ermi@gmail.com", phone: "+63 917 123 4567", date_of_birth: "2005-07-06", address: "Taglatawan, Bayugan City" })
assert.equal(r.fullName, "Ermi Cagadas")
r = await call("POST /me/change-password", () => services.profile.changePassword({ currentPassword: "Ermi@2005", newPassword: "N3w!Passw0rd" }))
eq(captured["POST /me/change-password"].body, { current_password: "Ermi@2005", new_password: "N3w!Passw0rd" }); assert.equal(r.lastPasswordChange, T0)

r = await call("GET /me/notification-preferences", () => services.settings.getNotificationPrefs())
eq(r, { email: true, sms: false, push: true, transactionAlerts: true, billReminders: true, promotions: false })
r = await call("PATCH /me/notification-preferences", () => services.settings.updateNotificationPrefs({ sms: true, billReminders: false }))
eq(captured["PATCH /me/notification-preferences"].body, { sms_enabled: true, bill_reminders: false }); assert.equal(r.sms, true)
r = await call("GET /me/security", () => services.settings.getSecurity()); eq(r, { twoFactor: true, biometric: false, loginAlerts: true })
r = await call("PATCH /me/security", () => services.settings.updateSecurity({ biometric: true }))
eq(captured["PATCH /me/security"].body, { biometric: true })
r = await call("GET /me/settings", () => services.settings.getUserSettings()); eq(r, { theme: "dark", language: "fil", balanceHidden: true })
await call("PATCH /me/settings", () => services.settings.updateUserSettings({ theme: "dark", language: "fil", balanceHidden: true }))
eq(captured["PATCH /me/settings"].body, { theme: "dark", language: "fil", balance_hidden: true })

r = await call("GET /sessions", () => services.sessions.list())
eq(r.map(s => [s.id, s.device, s.status, s.current]), [["ses-1", "Chrome on Windows", "active", true], ["ses-2", "Safari on Mac", "revoked", false]])
await call("DELETE /sessions/:id", () => services.sessions.revoke("ses-2")); assert.equal(captured["DELETE /sessions/:id"].path, "/sessions/ses-2")
r = await call("DELETE /sessions", () => services.sessions.revokeOthers())
eq(captured["DELETE /sessions"].query, { exclude_current: true }); eq(r, { revoked: 2 })

// ---------------------------------------------------------------- accounts
r = await call("GET /accounts", () => services.accounts.list())
eq(r[0], { id: "acc-1", accountNumber: "5478123498761234", accountType: "savings", status: "active", balance: 4825075, updatedAt: T0 })
r = await call("GET /accounts/:id", () => services.accounts.get("acc-1")); assert.equal(r.balance, 4825075)
r = await call("GET /accounts/lookup", () => services.accounts.lookup("1024783456001234"))
eq(captured["GET /accounts/lookup"].query, { account_number: "1024783456001234" }); eq(r, { accountId: "acc-9", holderName: "Maria Reyes", bank: "PALDO" })
r = await call("POST /accounts", () => services.accounts.open("checking"))
eq(captured["POST /accounts"].body, { account_type: "checking" }); assert.equal(r.accountType, "checking"); assert.equal(r.balance, 0)

// ---------------------------------------------------------------- transactions + money movement
r = await call("GET /transactions", () => services.transactions.list())
assert.equal(r.length, 4)
const transfer = r[0]
eq([transfer.amount, transfer.fee, transfer.balanceAfter, transfer.reference, transfer.accountId], [120000, 1500, 4703575, "PLD-20261128-0025", "acc-1"])
eq(transfer.detail, { recipientName: "Juan Dela Cruz", recipientAccount: "5021783400019843", recipientBank: "BPI", recipientAccountId: undefined, note: "Shared expenses" })
assert.equal(r[1].detail, undefined, "deposits have no subtype detail")
eq(r[2].detail, { biller: "Metro Power & Light", billCategory: "Electricity", accountReference: "8234500123" })
eq(r[3].detail, { goalName: "Laptop Fund", goalId: "goal-1" })
r = await call("GET /transactions/:id", () => services.transactions.get("txn-101")); assert.equal(r.id, "txn-101")

r = await call("POST /accounts/:id/deposit", () => services.deposits.create({ accountId: "acc-1", amount: 250050, description: "Allowance deposit", method: "bank", fundingDetail: "BPI", password: "Paldo@2026", idempotencyKey: KEY }))
eq(captured["POST /accounts/:id/deposit"].body, { amount: "2500.50", description: "Allowance deposit", method: "bank", funding_detail: "BPI", password: "Paldo@2026" })
assert.equal(captured["POST /accounts/:id/deposit"].path, "/accounts/acc-1/deposit"); assert.equal(r.direction, "credit"); assert.equal(r.amount, 250050)
r = await call("POST /accounts/:id/withdraw", () => services.withdrawals.create({ accountId: "acc-1", amount: 100000, description: "Cash withdrawal", password: "Paldo@2026", idempotencyKey: KEY }))
eq(captured["POST /accounts/:id/withdraw"].body, { amount: "1000.00", description: "Cash withdrawal", password: "Paldo@2026" }); assert.equal(r.type, "withdrawal")
r = await call("POST /transfers", () => services.transfers.create({ sourceAccountId: "acc-1", recipient: { name: "Juan Dela Cruz", bank: "BPI", accountNumber: "5021783400019843" }, amount: 120000, note: "Shared expenses", otp: "123456", idempotencyKey: KEY }))
eq(captured["POST /transfers"].body, { source_account_id: "acc-1", recipient_name: "Juan Dela Cruz", recipient_account: "5021783400019843", recipient_bank: "BPI", recipient_account_id: null, amount: "1200.00", note: "Shared expenses", otp: "123456" })
assert.equal(r.fee, 1500)

// ---------------------------------------------------------------- beneficiaries
r = await call("GET /beneficiaries", () => services.beneficiaries.list()); eq(r[0], { id: "ben-1", name: "Juan Dela Cruz", nickname: "Roommate", accountNumber: "5021783400019843", bankName: "BPI", accountId: undefined })
const benInput = { name: "Juan Dela Cruz", nickname: "Roommate", accountNumber: "5021783400019843", bankName: "BPI" }
await call("POST /beneficiaries", () => services.beneficiaries.create(benInput)); eq(captured["POST /beneficiaries"].body, { name: "Juan Dela Cruz", nickname: "Roommate", account_number: "5021783400019843", bank_name: "BPI" })
r = await call("PUT /beneficiaries/:id", () => services.beneficiaries.update("ben-1", { ...benInput, nickname: "Flatmate" })); assert.equal(r.nickname, "Flatmate"); assert.equal(captured["PUT /beneficiaries/:id"].path, "/beneficiaries/ben-1")
await call("DELETE /beneficiaries/:id", () => services.beneficiaries.remove("ben-1"))

// ---------------------------------------------------------------- bills
r = await call("GET /bill-categories", () => services.bills.categories()); eq(r, [{ id: "cat-1", name: "Electricity", icon: "⚡" }])
r = await call("GET /billers", () => services.bills.billers("cat-1"))
eq(captured["GET /billers"].query, { category_id: "cat-1" })
eq(r[0], { id: "bil-1", categoryId: "cat-1", category: "Electricity", name: "Metro Power & Light", referenceLabel: "10-digit account number", referencePattern: "^\\d{10}$", minAmount: 10000, maxAmount: 5000000, status: "active" })
r = await call("POST /bill-payments", () => services.bills.pay({ billerId: "bil-1", accountId: "acc-1", accountReference: "8234500123", amount: 238000, idempotencyKey: KEY }))
eq(captured["POST /bill-payments"].body, { biller_id: "bil-1", account_id: "acc-1", account_reference: "8234500123", amount: "2380.00" }); assert.equal(r.detail.billCategory, "Electricity")

// ---------------------------------------------------------------- goals
r = await call("GET /savings-goals", () => services.goals.list())
eq(r[0], { id: "goal-1", name: "Laptop Fund", accountId: "acc-1", targetAmount: 4000000, savedAmount: 220000, targetDate: "2027-06-30", iconColor: "red", status: "active" })
const goalInput = { name: "Laptop Fund", accountId: "acc-1", targetAmount: 4000000, targetDate: "2027-06-30", iconColor: "red" }
const goalBody = { name: "Laptop Fund", account_id: "acc-1", target_amount: "40000.00", target_date: "2027-06-30", icon_color: "red" }
await call("POST /savings-goals", () => services.goals.create(goalInput)); eq(captured["POST /savings-goals"].body, goalBody)
await call("PATCH /savings-goals/:id", () => services.goals.update("goal-1", goalInput)); eq(captured["PATCH /savings-goals/:id"].body, goalBody)
await services.goals.cancel("goal-1"); eq(last.body, { status: "cancelled" }); assert.equal(last.method, "PATCH")
r = await call("POST /savings-goals/:id/contributions", () => services.goals.contribute({ goalId: "goal-1", accountId: "acc-1", amount: 50000, idempotencyKey: KEY }))
eq(captured["POST /savings-goals/:id/contributions"].body, { account_id: "acc-1", amount: "500.00" }); assert.equal(r.detail.goalId, "goal-1")

// ---------------------------------------------------------------- notifications
r = await call("GET /notifications", () => services.notifications.list())
eq(r[0], { id: "n-1", title: "Transaction completed", description: "Juan Dela Cruz · ₱1,200.00", icon: "check", createdAt: T0, read: false, link: undefined, transactionId: "txn-101" })
await call("POST /notifications/read", () => services.notifications.markRead(["n-1", "n-2"])); eq(captured["POST /notifications/read"].body, { ids: ["n-1", "n-2"] })
await call("POST /notifications/read-all", () => services.notifications.markAllRead())

// ---------------------------------------------------------------- admin
r = await call("GET /admin/billers", () => services.admin.listBillers()); assert.equal(r[0].maxAmount, 5000000)
const billerInput = { categoryId: "cat-1", name: "Metro Power & Light", referenceLabel: "10-digit account number", referencePattern: "^\\d{10}$", minAmount: 10000, maxAmount: 5000000, status: "active" }
const billerBody = { category_id: "cat-1", name: "Metro Power & Light", reference_label: "10-digit account number", reference_pattern: "^\\d{10}$", min_amount: "100.00", max_amount: "50000.00", status: "active" }
await call("POST /admin/billers", () => services.admin.createBiller(billerInput)); eq(captured["POST /admin/billers"].body, billerBody)
await call("PATCH /admin/billers/:id", () => services.admin.updateBiller("bil-1", billerInput)); eq(captured["PATCH /admin/billers/:id"].body, billerBody)
await services.admin.setBillerStatus("bil-1", "inactive"); eq(last.body, { status: "inactive" }); assert.equal(last.method, "PATCH")
r = await call("GET /admin/bill-categories", () => services.admin.listCategories()); eq(r, [{ id: "cat-1", name: "Electricity", icon: "⚡" }])
await call("POST /admin/bill-categories", () => services.admin.createCategory({ name: "Electricity", icon: "⚡" })); eq(captured["POST /admin/bill-categories"].body, { name: "Electricity", icon: "⚡" })
await call("PUT /admin/bill-categories/:id", () => services.admin.updateCategory("cat-1", { name: "Power", icon: "⚡" })); eq(captured["PUT /admin/bill-categories/:id"].body, { name: "Power", icon: "⚡" })

// ---------------------------------------------------------------- idempotency header exactly where promised
const IDEMPOTENT = ["POST /accounts/:id/deposit", "POST /accounts/:id/withdraw", "POST /transfers", "POST /bill-payments", "POST /savings-goals/:id/contributions"]
for (const key of IDEMPOTENT) assert.equal(captured[key].headers["Idempotency-Key"], KEY, key)
for (const [key, req] of Object.entries(captured)) if (!IDEMPOTENT.includes(key)) assert.ok(!req.headers?.["Idempotency-Key"], `${key} must not send Idempotency-Key`)

// ---------------------------------------------------------------- error handling
const failure = (status, body) => Object.assign(new Error("fail"), { response: status ? { status } : undefined, data: body })
const attempt = async (fn) => { try { await fn(); return null } catch (e) { return e } }
const expectError = async (status, body, fn = () => services.accounts.list()) => { failWith = failure(status, body); const e = await attempt(fn); failWith = null; return e }

let e = await expectError(422, { error: { code: "VALIDATION_ERROR", message: "Please review the highlighted fields.", fields: { account_reference: "Enter a valid 10-digit account number.", amount: ["Amount must be between ₱100.00 and ₱50,000.00.", "second message ignored"], current_password: "Incorrect password." } } })
assert.ok(e instanceof ApiError); eq([e.status, e.code, e.message], [422, "VALIDATION_ERROR", "Please review the highlighted fields."])
eq(e.fields, { accountReference: "Enter a valid 10-digit account number.", amount: "Amount must be between ₱100.00 and ₱50,000.00.", currentPassword: "Incorrect password." })
e = await expectError(0, undefined); eq([e.status, e.code], [0, "NETWORK_ERROR"]); assert.match(e.message, /Can’t reach PALDO/)
e = await expectError(500, "<html>Bad gateway</html>"); eq([e.status, e.code], [500, "HTTP_500"]); assert.equal(e.fields, null)
e = await expectError(403, { error: { code: "ACCOUNT_NOT_ACTIVE", message: "This account is frozen." } }); assert.equal(e.message, "This account is frozen.")
e = await expectError(409, { code: "DUPLICATE_BENEFICIARY", message: "You already saved this account." }); assert.equal(e.code, "DUPLICATE_BENEFICIARY", "an unwrapped error body is tolerated")

// 401 on a protected call ends the session; a 401 from /auth/* (wrong password) must not
unauthorized = 0
e = await expectError(401, { error: { code: "UNAUTHENTICATED", message: "Your session has expired. Please log in again." } }); assert.equal(unauthorized, 1); assert.equal(e.status, 401)
e = await expectError(401, { error: { code: "INVALID_CREDENTIALS", message: "Incorrect email, username or password." } }, () => services.auth.login({ identity: "ermi", password: "x" }))
assert.equal(unauthorized, 1, "login 401 is not a session expiry"); assert.equal(e.code, "INVALID_CREDENTIALS")

// success envelope: { data } is unwrapped; a bare body is accepted too
globalThis.$fetch = async () => [F.account]; eq((await services.accounts.list())[0].id, "acc-1")
// no backend URL configured -> clear developer error, no network call
configureHttp({ baseURL: "" }); let called = false; globalThis.$fetch = async () => { called = true }
e = await attempt(() => services.accounts.list()); eq([e.code, called], ["NO_API_BASE_URL", false])
configureHttp({ baseURL: "https://api.paldo.test/v1" })

// ---------------------------------------------------------------- optional dump (used to author the contract examples)
if (process.env.PALDO_DUMP) writeFileSync(process.env.PALDO_DUMP, JSON.stringify({ captured, fixtures: F }, null, 2))

// ---------------------------------------------------------------- the CONTRACT DOCUMENT must agree with all of the above
const docPath = fileURLToPath(new URL("../docs/API_INTEGRATION_CONTRACT.md", import.meta.url))
if (existsSync(docPath)) {
  const doc = readFileSync(docPath, "utf8")
  // 1. endpoint table <-> endpoints the frontend really calls
  const rows = [...doc.matchAll(/^\| (GET|POST|PATCH|PUT|DELETE) \| `([^`]+)` \| ([^|]+) \| ([^|]+) \|/gm)].map((m) => ({ key: `${m[1]} ${m[2].split("?")[0]}`, source: m[3].trim(), used: m[4].trim() }))
  const documented = new Set(rows.map((x) => x.key))
  const usedByUi = rows.filter((x) => /^yes/i.test(x.used)).map((x) => x.key)
  for (const key of Object.keys(captured)) assert.ok(documented.has(key), `endpoint called by the frontend but missing from the contract: ${key}`)
  for (const key of usedByUi) assert.ok(captured[key], `contract says the frontend uses ${key}, but no service calls it`)
  assert.equal(new Set(usedByUi).size, usedByUi.length, "an endpoint is listed twice in the contract")
  // 2. request examples == what the code really sends
  const reqs = [...doc.matchAll(/<!-- request: (GET|POST|PATCH|PUT|DELETE) (\S+)( header:Idempotency-Key)? -->\s*```json\n([\s\S]*?)```/g)]
  const documentedRequests = new Set(reqs.map((m) => `${m[1]} ${m[2]}`))
  for (const key of Object.keys(captured)) if (captured[key].body !== undefined) assert.ok(documentedRequests.has(key), `the frontend sends a request body for ${key} but the contract has no example for it`)
  for (const m of reqs) {
    const key = `${m[1]} ${m[2]}`
    assert.ok(captured[key], `contract documents a request the frontend never sends: ${key}`)
    eq(JSON.parse(m[4]), captured[key].body, `request body for ${key} differs from the code`)
  }
  // 3. response examples parse through the real adapters
  const adapters = {}
  for (const file of ["auth", "accounts", "transactions", "beneficiaries", "bills", "goals", "notifications", "settings", "sessions"]) Object.assign(adapters, await import(`${ROOT}/services/adapters/${file}.js`))
  const resps = [...doc.matchAll(/<!-- response: (\S+) (\S+) adapter=(\w+) -->\s*```json\n([\s\S]*?)```/g)]
  assert.ok(resps.length >= 15, `expected response examples (found ${resps.length})`)
  for (const m of resps) {
    const body = JSON.parse(m[4]); const data = body.data ?? body
    const item = Array.isArray(data) ? data[0] : (data.transaction ?? data)
    assert.ok(adapters[m[3]], `unknown adapter ${m[3]}`)
    const model = adapters[m[3]](item)
    for (const [k, v] of Object.entries(model)) if (v === undefined && !["detail", "accountId", "link", "transactionId", "phone", "dateOfBirth", "address"].includes(k)) assert.fail(`${m[1]} ${m[2]}: example is missing data for "${k}"`)
    for (const [k, v] of Object.entries(model)) if (typeof v === "number") assert.ok(Number.isFinite(v), `${m[1]} ${m[2]}: "${k}" is not a finite number`)
  }
  // 4. the "Idempotency-Key" list in the document
  const doclist = (doc.match(/<!-- idempotency: ([^>]+) -->/) || [])[1]?.split(",").map((x) => x.trim()) ?? []
  eq([...doclist].sort(), [...IDEMPOTENT].sort())
}
console.log(`API CONTRACT TESTS PASSED (${Object.keys(captured).length} endpoints exercised${existsSync(docPath) ? ", contract document verified" : ""})`)
