import assert from "node:assert/strict"
import { installStorage } from "./helpers/storage.mjs"
// Run with: npm run test:logic (needs only Node; no install step)
const ROOT = process.env.PALDO_TEST_ROOT
if (!ROOT) throw new Error("Run this through `npm run test:logic` (it sets PALDO_TEST_ROOT).")
const store = installStorage()
const { services, configureServices } = await import(`${ROOT}/services/index.js`)
configureServices({ useMocks: true })
const code = (c, s) => e => e.code === c && (s === undefined || e.status === s)
const acct = async id => (await services.accounts.list()).find(a => a.id === id)
await services.auth.login({ identity: "ermi", password: "Ermi@2005" })

// ---------- bills catalogue (global, shared)
const cats = await services.bills.categories()
assert.deepEqual(cats.map(c => c.name), ["Electricity", "Water", "Internet", "Mobile Load"])
const all = await services.bills.billers()
assert.equal(all.length, 5); assert.ok(all.every(b => b.category && Number.isInteger(b.minAmount) && b.minAmount < b.maxAmount))
const mobile = await services.bills.billers("category-mobile")
assert.deepEqual(mobile.map(b => [b.name, b.status]), [["TeleGo Mobile", "active"], ["QuickLoad", "inactive"]])
assert.ok(all.every(b => { try { new RegExp(b.referencePattern); return true } catch { return false } }))

// ---------- paying bills
const s0 = (await acct("acc-savings")).balance
const pay = (o) => services.bills.pay({ billerId: "biller-metro", accountId: "acc-savings", accountReference: "8234500123", amount: 238000, idempotencyKey: Math.random().toString(), ...o })
const tx = await pay({ idempotencyKey: "b1" })
assert.equal(tx.type, "bill_payment"); assert.equal(tx.description, "Metro Power & Light")
assert.deepEqual(tx.detail, { biller: "Metro Power & Light", billCategory: "Electricity", accountReference: "8234500123" })
assert.equal((await acct("acc-savings")).balance, s0 - 238000); assert.equal(tx.fee, 0)
assert.equal((await pay({ idempotencyKey: "b1" })).id, tx.id); assert.equal((await acct("acc-savings")).balance, s0 - 238000, "idempotent")
await assert.rejects(() => pay({ accountReference: "123" }), e => e.code === "VALIDATION_ERROR" && Boolean(e.fields.accountReference))
await assert.rejects(() => pay({ amount: 9999 }), e => Boolean(e.fields?.amount && /between/.test(e.fields.amount)))
await assert.rejects(() => pay({ amount: 5000001 }), e => Boolean(e.fields?.amount))
await assert.rejects(() => pay({ billerId: "biller-quickload", accountReference: "09171234567", amount: 5000 }), code("BILLER_UNAVAILABLE", 409))
await assert.rejects(() => pay({ billerId: "nope" }), code("BILLER_NOT_FOUND", 404))
await assert.rejects(() => pay({ accountId: "acc-frozen" }), code("ACCOUNT_NOT_ACTIVE"))
await assert.rejects(() => pay({ accountId: "acc-checking", amount: 5000000, billerId: "biller-metro" }), code("INSUFFICIENT_FUNDS"))
const tele = await pay({ billerId: "biller-telego", accountReference: "09171234567", amount: 10000 })
assert.equal(tele.detail.billCategory, "Mobile Load")
await assert.rejects(() => pay({ billerId: "biller-telego", accountReference: "9171234567", amount: 10000 }), e => Boolean(e.fields?.accountReference), "mobile must start with 09")
assert.equal((await services.bills.pay({ billerId: "biller-fiberlink", accountId: "acc-savings", accountReference: "FL90021144", amount: 149900, idempotencyKey: "b9" })).detail.billCategory, "Internet")

// ---------- goals: list / create / update
let goals = await services.goals.list()
assert.equal(goals.length, 3)
const laptop = goals.find(g => g.id === "goal-laptop"); const saved0 = laptop.savedAmount; assert.ok(saved0 > 0)
const g = await services.goals.create({ name: "  Graduation trip ", accountId: "acc-savings", targetAmount: 500000, targetDate: "2027-05-01", iconColor: "blue" })
assert.equal(g.name, "Graduation trip"); assert.equal(g.status, "active"); assert.equal(g.savedAmount, 0); assert.equal(g.iconColor, "blue")
await assert.rejects(() => services.goals.create({ name: "", accountId: "nope", targetAmount: 0, targetDate: "" }), e => e.code === "VALIDATION_ERROR" && ["name", "targetAmount", "targetDate", "accountId"].every(k => e.fields[k]))
const upd = await services.goals.update(g.id, { name: "Grad trip", accountId: "acc-checking", targetAmount: 600000, targetDate: "2027-06-01", iconColor: "gold" })
assert.deepEqual([upd.name, upd.accountId, upd.targetAmount, upd.iconColor], ["Grad trip", "acc-checking", 600000, "gold"])
await assert.rejects(() => services.goals.update("nope", { name: "x", accountId: "acc-savings", targetAmount: 1, targetDate: "2027-01-01" }), code("GOAL_NOT_FOUND", 404))

// ---------- contributions + completion
const before = (await acct("acc-savings")).balance
const c1 = await services.goals.contribute({ goalId: g.id, accountId: "acc-savings", amount: 200000, idempotencyKey: "g1" })
assert.equal(c1.type, "goal_contribution"); assert.equal(c1.detail.goalId, g.id); assert.equal(c1.description, "Grad trip")
assert.equal((await acct("acc-savings")).balance, before - 200000)
let cur = (await services.goals.list()).find(x => x.id === g.id)
assert.equal(cur.savedAmount, 200000); assert.equal(cur.status, "active")
assert.equal((await services.goals.contribute({ goalId: g.id, accountId: "acc-savings", amount: 200000, idempotencyKey: "g1" })).id, c1.id, "idempotent")
assert.equal((await acct("acc-savings")).balance, before - 200000)
await services.goals.contribute({ goalId: g.id, accountId: "acc-savings", amount: 400000, idempotencyKey: "g2" })
cur = (await services.goals.list()).find(x => x.id === g.id)
assert.equal(cur.savedAmount, 600000); assert.equal(cur.status, "completed", "auto-completes at target")
await assert.rejects(() => services.goals.contribute({ goalId: g.id, accountId: "acc-savings", amount: 100, idempotencyKey: "g3" }), code("GOAL_NOT_ACTIVE", 409))
// raising the target re-opens it (status is derived, never stuck)
assert.equal((await services.goals.update(g.id, { ...upd, targetAmount: 900000 })).status, "active")
// failures
await assert.rejects(() => services.goals.contribute({ goalId: g.id, accountId: "acc-frozen", amount: 100, idempotencyKey: "g4" }), code("ACCOUNT_NOT_ACTIVE"))
await assert.rejects(() => services.goals.contribute({ goalId: g.id, accountId: "acc-checking", amount: 999999999, idempotencyKey: "g5" }), code("INSUFFICIENT_FUNDS"))
await assert.rejects(() => services.goals.contribute({ goalId: g.id, accountId: "acc-savings", amount: 0, idempotencyKey: "g6" }), code("INVALID_AMOUNT"))
// cancel keeps history; no more contributions
const checkingBefore = (await acct("acc-checking")).balance
const savingsBefore = (await acct("acc-savings")).balance
const cancelled = await services.goals.cancel(g.id)
assert.equal(cancelled.status, "cancelled"); assert.equal(cancelled.savedAmount, 0, "saved money was refunded")
// refund goes to the goal's linked account (acc-checking), not the account that funded the contributions
assert.equal((await acct("acc-checking")).balance, checkingBefore + 600000, "refund credited to the goal's account")
assert.equal((await acct("acc-savings")).balance, savingsBefore, "other accounts untouched")
const refunds = (await services.transactions.list()).filter(t => t.type === "goal_refund" && t.detail.goalId === g.id)
assert.equal(refunds.length, 1); assert.equal(refunds[0].direction, "credit"); assert.equal(refunds[0].amount, 600000); assert.equal(refunds[0].accountId, "acc-checking")
assert.equal(refunds[0].balanceAfter, checkingBefore + 600000)
assert.equal((await services.transactions.list()).filter(t => t.type === "goal_contribution" && t.detail.goalId === g.id).length, 2, "contribution history kept")
// a second cancel (double click / retry) is rejected and never pays twice
await assert.rejects(() => services.goals.cancel(g.id), code("GOAL_NOT_ACTIVE", 409))
assert.equal((await acct("acc-checking")).balance, checkingBefore + 600000, "no second refund")
assert.equal((await services.transactions.list()).filter(t => t.type === "goal_refund" && t.detail.goalId === g.id).length, 1)
await assert.rejects(() => services.goals.contribute({ goalId: g.id, accountId: "acc-savings", amount: 100, idempotencyKey: "g7" }), code("GOAL_NOT_ACTIVE"))
// zero-savings goal: cancels with no refund transaction and no balance change
const zero = await services.goals.create({ name: "Empty goal", accountId: "acc-savings", targetAmount: 100000, targetDate: "2027-05-01" })
const zeroBefore = (await acct("acc-savings")).balance; const txCount = (await services.transactions.list()).length
const zeroCancelled = await services.goals.cancel(zero.id)
assert.equal(zeroCancelled.status, "cancelled"); assert.equal(zeroCancelled.savedAmount, 0)
assert.equal((await acct("acc-savings")).balance, zeroBefore); assert.equal((await services.transactions.list()).length, txCount)
// failed cancel: refund can't be posted to a frozen account -> goal stays active, nothing changes
const stuck = await services.goals.create({ name: "Frozen target", accountId: "acc-savings", targetAmount: 900000, targetDate: "2027-05-01" })
await services.goals.contribute({ goalId: stuck.id, accountId: "acc-savings", amount: 150000, idempotencyKey: "f1" })
await services.goals.update(stuck.id, { name: "Frozen target", accountId: "acc-frozen", targetAmount: 900000, targetDate: "2027-05-01" })
const frozenBefore = (await acct("acc-frozen")).balance; const txBefore = (await services.transactions.list()).length
await assert.rejects(() => services.goals.cancel(stuck.id), code("ACCOUNT_NOT_ACTIVE"))
assert.equal((await services.goals.list()).find(x => x.id === stuck.id).status, "active", "failed cancel leaves goal active")
assert.equal((await acct("acc-frozen")).balance, frozenBefore); assert.equal((await services.transactions.list()).length, txBefore)
await assert.rejects(() => services.goals.cancel("nope"), code("GOAL_NOT_FOUND", 404))
// seeded Laptop Fund unaffected, and ledger shows the contributions
assert.equal((await services.goals.list()).find(x => x.id === "goal-laptop").savedAmount, saved0)
const hist = (await services.transactions.list()).filter(t => t.type === "goal_contribution" && t.detail.goalId === g.id)
assert.equal(hist.length, 2)

// ---------- new customer: empty goals, but the SAME shared billers; billers edited globally are visible to all
await services.auth.register({ fullName: "Jamie Cruz", email: "jamie@x.com", username: "jamie1", phone: "+63", dateOfBirth: "2000-01-01", password: "Str0ng!Pass" })
assert.equal((await services.goals.list()).length, 0)
assert.equal((await services.bills.billers()).length, 5)
const jacc = (await services.accounts.list())[0]
await services.deposits.create({ accountId: jacc.id, amount: 1000000, description: "x", password: "Str0ng!Pass", idempotencyKey: "j1" })
const jg = await services.goals.create({ name: "Phone", accountId: jacc.id, targetAmount: 300000, targetDate: "2027-01-01" })
await services.goals.contribute({ goalId: jg.id, accountId: jacc.id, amount: 300000, idempotencyKey: "j2" })
assert.equal((await services.goals.list())[0].status, "completed")
await services.auth.login({ identity: "ermi", password: "Ermi@2005" })
assert.ok(!(await services.goals.list()).some(x => x.name === "Phone"), "goals are per-customer")
console.log("PHASE 5 DATA-LAYER TESTS PASSED")
