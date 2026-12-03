import assert from "node:assert/strict"
import { installStorage } from "./helpers/storage.mjs"
// Run with: npm run test:logic (needs only Node; no install step)
const ROOT = process.env.PALDO_TEST_ROOT
if (!ROOT) throw new Error("Run this through `npm run test:logic` (it sets PALDO_TEST_ROOT).")
const store = installStorage()
const { services, configureServices } = await import(`${ROOT}/services/index.js`)
const { describeBrowser } = await import(`${ROOT}/shared/device.js`)
configureServices({ useMocks: true })
const code = (c, s) => e => e.code === c && (s === undefined || e.status === s)
const login = (identity, password) => services.auth.login({ identity, password })
const A = "Paldo@2026"

// ---------- device names
assert.equal(describeBrowser("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36"), "Chrome on Windows")
assert.equal(describeBrowser("Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/120.0 Safari/537.36 Edg/120.0"), "Edge on Windows")
assert.equal(describeBrowser("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1"), "Safari on iOS")
assert.equal(describeBrowser("Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36"), "Chrome on Android")
assert.equal(describeBrowser("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15"), "Safari on Mac")
assert.equal(describeBrowser("Mozilla/5.0 (X11; Linux x86_64; rv:121.0) Gecko/20100101 Firefox/121.0"), "Firefox on Linux")
assert.equal(describeBrowser(""), "Unknown device")

// ---------- profile edit
let s = await login("ermi", A)
let u = await services.profile.update({ fullName: "Ermi Cagadas", email: "ermi@gmail.com", phone: "+63 917 999 0000", dateOfBirth: "2002-04-18", address: "Pasig City" })
assert.deepEqual([u.fullName, u.email, u.phone, u.address, u.username], ["Ermi Cagadas", "ermi@gmail.com", "+63 917 999 0000", "Pasig City", "ermi"])
assert.ok(!("password" in u) && !("passwordHash" in u))
assert.equal((await services.auth.me(s.accessToken)).fullName, "Ermi Cagadas", "restore returns the edited profile")
assert.equal((await login("ermi@gmail.com", A)).user.fullName, "Ermi Cagadas", "new email works for login")
await assert.rejects(() => login("ermi@paldo.app", A), code("INVALID_CREDENTIALS"), "old email no longer works")
await assert.rejects(() => services.profile.update({ fullName: "", email: "nope", phone: "" }), e => e.code === "VALIDATION_ERROR" && Boolean(e.fields.fullName && e.fields.email && e.fields.phone))
await assert.rejects(() => services.profile.update({ fullName: "A", email: "sofia@gmail.com", phone: "1" }), e => e.fields?.email === "Email already taken.")
assert.equal((await services.profile.update({ fullName: "Ermi Cagadas", email: "ermi@gmail.com", phone: "1", dateOfBirth: "2002-04-18" })).email, "ermi@gmail.com", "keeping your own email is fine")

// ---------- change password
await assert.rejects(() => services.profile.changePassword({ currentPassword: "wrong-pass-1", newPassword: "N3w!Passw0rd" }), e => e.code === "INVALID_PASSWORD" && e.status === 422 && Boolean(e.fields.currentPassword))
await assert.rejects(() => services.profile.changePassword({ currentPassword: A, newPassword: "weak" }), e => Boolean(e.fields?.newPassword))
await assert.rejects(() => services.profile.changePassword({ currentPassword: A, newPassword: A }), e => /different/.test(e.fields?.newPassword))
const before = (await services.auth.me(s.accessToken)).lastPasswordChange
const changed = await services.profile.changePassword({ currentPassword: A, newPassword: "N3w!Passw0rd" })
assert.ok(changed.lastPasswordChange > before)
await assert.rejects(() => login("ermi", A), code("INVALID_CREDENTIALS"), "OLD password stops working")
s = await login("ermi", "N3w!Passw0rd"); assert.equal(s.user.username, "ermi")
assert.equal(s.user.lastPasswordChange, changed.lastPasswordChange)
// deposits now require the new password
const acc = (await services.accounts.list())[0]
await assert.rejects(() => services.deposits.create({ accountId: acc.id, amount: 100, description: "x", password: A, idempotencyKey: "p1" }), code("INVALID_PASSWORD"))
await services.deposits.create({ accountId: acc.id, amount: 100, description: "x", password: "N3w!Passw0rd", idempotencyKey: "p2" })

// ---------- settings persistence
assert.deepEqual(await services.settings.getNotificationPrefs(), { email: true, sms: false, push: true, transactionAlerts: true, billReminders: true, promotions: false })
assert.equal((await services.settings.updateNotificationPrefs({ sms: true, promotions: true })).sms, true)
assert.equal((await services.settings.getNotificationPrefs()).promotions, true); assert.equal((await services.settings.getNotificationPrefs()).email, true, "patch merges")
assert.deepEqual(await services.settings.getSecurity(), { twoFactor: true, biometric: false, loginAlerts: true })
assert.equal((await services.settings.updateSecurity({ biometric: true })).biometric, true)
assert.deepEqual(await services.settings.getUserSettings(), { theme: null, language: null, balanceHidden: null }, "unset = keep local choice")
assert.deepEqual(await services.settings.updateUserSettings({ theme: "dark", language: "fil", balanceHidden: true }), { theme: "dark", language: "fil", balanceHidden: true })

// ---------- sessions
let list = await services.sessions.list()
assert.equal(list.filter(x => x.current).length, 1); assert.equal(list[0].current, true, "current first")
assert.ok(list.some(x => x.status === "revoked" && x.device === "Safari on Mac"), "seeded revoked session present")
const others = list.filter(x => !x.current && x.status === "active")
assert.ok(others.length >= 2)
await assert.rejects(() => services.sessions.revoke(list[0].id), code("CURRENT_SESSION", 422))
await assert.rejects(() => services.sessions.revoke("nope"), code("SESSION_NOT_FOUND", 404))
await services.sessions.revoke(others[0].id)
assert.equal((await services.sessions.list()).find(x => x.id === others[0].id).status, "revoked")
const out = await services.sessions.revokeOthers(); assert.equal(out.revoked, others.length - 1)
list = await services.sessions.list(); assert.ok(list.filter(x => !x.current).every(x => x.status === "revoked")); assert.equal(list.find(x => x.current).status, "active")
// logging out revokes this session; logging in again makes a NEW current one
const cur = list.find(x => x.current).id
await services.auth.logout()
s = await login("ermi", "N3w!Passw0rd")
list = await services.sessions.list()
assert.equal(list.find(x => x.id === cur).status, "revoked"); assert.notEqual(list.find(x => x.current).id, cur)

// ---------- new customer: no fake devices, own settings
const reg = await services.auth.register({ fullName: "Jamie Cruz", email: "jamie@x.com", username: "jamie1", phone: "+63", dateOfBirth: "2000-01-01", password: "Str0ng!Pass" })
list = await services.sessions.list(); assert.equal(list.length, 1); assert.equal(list[0].current, true)
assert.equal((await services.settings.getNotificationPrefs()).sms, false, "settings are per user")
assert.equal((await services.profile.update({ fullName: "Jamie C.", email: "jamie@x.com", phone: "+63" })).fullName, "Jamie C.")
await services.profile.changePassword({ currentPassword: "Str0ng!Pass", newPassword: "An0ther!Pass" })
assert.equal((await login("jamie1", "An0ther!Pass")).user.fullName, "Jamie C."); await assert.rejects(() => login("jamie1", "Str0ng!Pass"), code("INVALID_CREDENTIALS"))

// ---------- reset sample data
await login("ermi", "N3w!Passw0rd")
const a0 = (await services.accounts.list())[0].balance
await services.deposits.create({ accountId: (await services.accounts.list())[0].id, amount: 12345, description: "tmp", password: "N3w!Passw0rd", idempotencyKey: "r1" })
assert.notEqual((await services.accounts.list())[0].balance, 4825075)
await services.devtools.resetData()
assert.equal((await services.accounts.list())[0].balance, 4825075, "sample user gets seed data back")
assert.equal((await services.transactions.list()).length, 24)
assert.equal((await services.sessions.list()).filter(x => x.current).length, 1, "still signed in with a current session")
assert.equal((await login("ermi", "N3w!Passw0rd")).user.username, "ermi", "credentials survive a data reset")
await login("jamie1", "An0ther!Pass")
await services.deposits.create({ accountId: (await services.accounts.list())[0].id, amount: 500000, description: "x", password: "An0ther!Pass", idempotencyKey: "r2" })
await services.devtools.resetData()
const ja = await services.accounts.list(); assert.equal(ja.length, 1); assert.equal(ja[0].balance, 0, "registered user resets to EMPTY, not Ermi's data")
assert.equal((await services.transactions.list()).length, 0)

// ---------- admin
await login("ermi", "N3w!Passw0rd")
for (const fn of [() => services.admin.listBillers(), () => services.admin.listCategories(), () => services.admin.createCategory({ name: "X", icon: "₱" }), () => services.admin.setBillerStatus("biller-metro", "inactive")])
  await assert.rejects(fn, code("FORBIDDEN", 403))
await login("sofia", "Sofia@2026")
const billers = await services.admin.listBillers(); assert.equal(billers.length, 5)
const cat = await services.admin.createCategory({ name: "Insurance", icon: "₱" }); assert.equal((await services.admin.listCategories()).length, 5)
await assert.rejects(() => services.admin.createCategory({ name: " insurance ", icon: "₱" }), e => Boolean(e.fields?.name))
await assert.rejects(() => services.admin.createCategory({ name: "", icon: "" }), e => Boolean(e.fields?.name && e.fields?.icon))
assert.equal((await services.admin.updateCategory(cat.id, { name: "Insurance & Care", icon: "⚡" })).name, "Insurance & Care")
await assert.rejects(() => services.admin.updateCategory(cat.id, { name: "water", icon: "₱" }), e => Boolean(e.fields?.name), "can't take another category's name")
await assert.rejects(() => services.admin.updateCategory("nope", { name: "z", icon: "₱" }), code("CATEGORY_NOT_FOUND", 404))
const good = { categoryId: cat.id, name: "SafeLife", referenceLabel: "Policy number", referencePattern: "^\\d{8}$", minAmount: 50000, maxAmount: 2000000, status: "active" }
const nb = await services.admin.createBiller(good)
assert.equal(nb.category, "Insurance & Care")
await assert.rejects(() => services.admin.createBiller(good), e => /already exists/.test(e.fields?.name))
for (const [patch, key] of [[{ name: "" }, "name"], [{ referenceLabel: "" }, "referenceLabel"], [{ referencePattern: "([" }, "referencePattern"], [{ minAmount: -1 }, "minAmount"], [{ maxAmount: 100 }, "maxAmount"], [{ status: "weird" }, "status"], [{ categoryId: "nope" }, "categoryId"]])
  await assert.rejects(() => services.admin.createBiller({ ...good, name: patch.name ?? "Other", ...patch }), e => Boolean(e.fields?.[key]), key)
assert.equal((await services.admin.updateBiller(nb.id, { ...good, name: "SafeLife PH", maxAmount: 3000000 })).maxAmount, 3000000)
assert.equal((await services.admin.setBillerStatus(nb.id, "inactive")).status, "inactive")
await assert.rejects(() => services.admin.setBillerStatus(nb.id, "weird"), e => Boolean(e.fields?.status))
await assert.rejects(() => services.admin.setBillerStatus("nope", "active"), code("BILLER_NOT_FOUND", 404))
// customers see admin changes immediately (shared catalogue)
await services.admin.setBillerStatus("biller-metro", "inactive"); await services.admin.setBillerStatus(nb.id, "active")
await login("ermi", "N3w!Passw0rd")
const seen = await services.bills.billers()
assert.equal(seen.find(b => b.id === "biller-metro").status, "inactive"); assert.equal(seen.find(b => b.id === nb.id).name, "SafeLife PH")
assert.ok((await services.bills.categories()).some(c => c.name === "Insurance & Care"))
const payFrom = (await services.accounts.list())[0].id
await assert.rejects(() => services.bills.pay({ billerId: "biller-metro", accountId: payFrom, accountReference: "8234500123", amount: 10000, idempotencyKey: "z1" }), code("BILLER_UNAVAILABLE", 409), "deactivated biller can't be paid")
const paid = await services.bills.pay({ billerId: nb.id, accountId: payFrom, accountReference: "12345678", amount: 60000, idempotencyKey: "z2" })
assert.equal(paid.detail.billCategory, "Insurance & Care")
console.log("PHASE 6 DATA-LAYER TESTS PASSED")
