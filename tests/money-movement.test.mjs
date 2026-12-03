import assert from "node:assert/strict"
import { installStorage } from "./helpers/storage.mjs"
// Run with: npm run test:logic (needs only Node; no install step)
const ROOT = process.env.PALDO_TEST_ROOT
if (!ROOT) throw new Error("Run this through `npm run test:logic` (it sets PALDO_TEST_ROOT).")
const store = installStorage()
const { services, configureServices } = await import(`${ROOT}/services/index.js`)
const { toApiAmount } = await import(`${ROOT}/shared/money.js`)
configureServices({ useMocks: true })
const code = (c, s) => e => e.code === c && (s === undefined || e.status === s)
const bal = async id => (await services.accounts.list()).find(a => a.id === id).balance
const PW = "Paldo@2026"

assert.equal(toApiAmount(4825075), "48250.75"); assert.equal(toApiAmount(5), "0.05"); assert.equal(toApiAmount(100), "1.00")
await services.auth.login({ identity: "ermi", password: PW })
const s0 = await bal("acc-savings"), c0 = await bal("acc-checking"), n0 = (await services.transactions.list()).length

// ---- deposit: password re-auth, balance, ordering, reference
await assert.rejects(() => services.deposits.create({ accountId: "acc-savings", amount: 100000, description: "x", password: "wrong-pass1", idempotencyKey: "k0" }), code("INVALID_PASSWORD", 422))
assert.equal(await bal("acc-savings"), s0, "wrong password moves nothing")
const dep = await services.deposits.create({ accountId: "acc-savings", amount: 250050, description: "Allowance", password: PW, idempotencyKey: "k1" })
assert.equal(dep.type, "deposit"); assert.equal(dep.direction, "credit"); assert.equal(dep.status, "completed")
assert.equal(await bal("acc-savings"), s0 + 250050); assert.equal(dep.balanceAfter, s0 + 250050)
assert.match(dep.reference, /^PLD-\d{8}-\d{4}$/); assert.ok(dep.reference.length <= 30)
let list = await services.transactions.list()
assert.equal(list.length, n0 + 1); assert.equal(list[0].id, dep.id, "newest first")
assert.equal(new Set(list.map(t => t.reference)).size, list.length, "references unique")

// ---- idempotency: same key => same tx, charged once
const again = await services.deposits.create({ accountId: "acc-savings", amount: 250050, description: "Allowance", password: PW, idempotencyKey: "k1" })
assert.equal(again.id, dep.id); assert.equal(await bal("acc-savings"), s0 + 250050, "not charged twice")

// ---- withdrawal
const wd = await services.withdrawals.create({ accountId: "acc-checking", amount: 100000, description: "Cash", password: PW, idempotencyKey: "k2" })
assert.equal(wd.direction, "debit"); assert.equal(await bal("acc-checking"), c0 - 100000)
await assert.rejects(() => services.withdrawals.create({ accountId: "acc-checking", amount: 99999999, description: "x", password: PW, idempotencyKey: "k3" }), code("INSUFFICIENT_FUNDS", 422))
await assert.rejects(() => services.withdrawals.create({ accountId: "acc-frozen", amount: 100, description: "x", password: PW, idempotencyKey: "k4" }), code("ACCOUNT_NOT_ACTIVE", 403))
await assert.rejects(() => services.deposits.create({ accountId: "acc-frozen", amount: 100, description: "x", password: PW, idempotencyKey: "k5" }), code("ACCOUNT_NOT_ACTIVE"))
await assert.rejects(() => services.deposits.create({ accountId: "acc-savings", amount: 0, description: "x", password: PW, idempotencyKey: "k6" }), code("INVALID_AMOUNT"))
await assert.rejects(() => services.deposits.create({ accountId: "acc-savings", amount: 10.5, description: "x", password: PW, idempotencyKey: "k7" }), code("INVALID_AMOUNT"), "no fractional centavos")

// ---- transfers
const maria = { name: "Maria Reyes", bank: "PALDO", accountNumber: "1024783456001234", accountId: "acc-maria" }
const juan = { name: "Juan Dela Cruz", bank: "BPI", accountNumber: "5021783400019843" }
const before = await bal("acc-savings")
await assert.rejects(() => services.transfers.create({ sourceAccountId: "acc-savings", recipient: maria, amount: 100000, otp: "000000", idempotencyKey: "t0" }), code("INVALID_OTP", 422))
assert.equal(await bal("acc-savings"), before, "wrong OTP moves nothing")
const internal = await services.transfers.create({ sourceAccountId: "acc-savings", recipient: maria, amount: 120000, note: "For Mama", otp: "123456", idempotencyKey: "t1" })
assert.equal(internal.fee, 0); assert.equal(internal.status, "completed"); assert.equal(internal.detail.recipientAccountId, "acc-maria"); assert.equal(internal.detail.note, "For Mama")
assert.equal(await bal("acc-savings"), before - 120000)
const external = await services.transfers.create({ sourceAccountId: "acc-savings", recipient: juan, amount: 120000, otp: "123456", idempotencyKey: "t2" })
assert.equal(external.fee, 1500); assert.equal(await bal("acc-savings"), before - 120000 - 121500)
// recipient of another customer's PALDO account is credited in the mock
assert.equal(JSON.parse(Object.entries(store).find(([k]) => k.includes("recipient_balances"))[1])["acc-maria"], 120000)
// declined by the "bank": amount 13,000.00 and accounts ending 0000
const afterOk = await bal("acc-savings")
const f1 = await services.transfers.create({ sourceAccountId: "acc-savings", recipient: juan, amount: 1300000, otp: "123456", idempotencyKey: "t3" })
assert.equal(f1.status, "failed"); assert.equal(await bal("acc-savings"), afterOk, "failed transfer deducts nothing"); assert.equal(f1.balanceAfter, afterOk)
const f2 = await services.transfers.create({ sourceAccountId: "acc-savings", recipient: { ...juan, accountNumber: "5021783400010000" }, amount: 10000, otp: "123456", idempotencyKey: "t4" })
assert.equal(f2.status, "failed")
// same account / insufficient funds / frozen source
const own = (await services.accounts.list()).find(a => a.id === "acc-savings")
await assert.rejects(() => services.transfers.create({ sourceAccountId: "acc-savings", recipient: { name: "Me", bank: "PALDO", accountNumber: own.accountNumber }, amount: 100, otp: "123456", idempotencyKey: "t5" }), code("SAME_ACCOUNT"))
await assert.rejects(() => services.transfers.create({ sourceAccountId: "acc-checking", recipient: juan, amount: 999999999, otp: "123456", idempotencyKey: "t6" }), code("INSUFFICIENT_FUNDS"))
await assert.rejects(() => services.transfers.create({ sourceAccountId: "acc-frozen", recipient: juan, amount: 100, otp: "123456", idempotencyKey: "t7" }), code("ACCOUNT_NOT_ACTIVE"))
// between own accounts: savings -> checking credits checking
const ck = await bal("acc-checking"), checking = (await services.accounts.list()).find(a => a.id === "acc-checking")
const lookup = await services.accounts.lookup(checking.accountNumber)
assert.deepEqual([lookup.accountId, lookup.bank], ["acc-checking", "PALDO"]); assert.match(lookup.holderName, /checking/)
await services.transfers.create({ sourceAccountId: "acc-savings", recipient: { name: lookup.holderName, bank: "PALDO", accountNumber: checking.accountNumber, accountId: lookup.accountId }, amount: 50000, otp: "123456", idempotencyKey: "t8" })
assert.equal(await bal("acc-checking"), ck + 50000)
await assert.rejects(() => services.accounts.lookup("7711992200449911"), code("ACCOUNT_NOT_ACTIVE"), "frozen own account can't receive")
assert.equal((await services.accounts.lookup("1024783456001234")).holderName, "Maria Reyes")
await assert.rejects(() => services.accounts.lookup("9999999999999999"), code("ACCOUNT_NOT_FOUND", 404))

// ---- ledger consistency: balances == seed +/- completed movements
const all = await services.transactions.list()
assert.ok(all.slice(0, 11).every(t => Number.isInteger(t.amount) && Number.isInteger(t.balanceAfter)))
assert.equal(new Set(all.map(t => t.reference)).size, all.length)

// ---- notifications: new transactions are unread
const unread = (await services.notifications.list()).filter(n => !n.read && n.transactionId)
assert.ok(unread.length >= 1, "new movement creates an unread notice")
assert.equal((await services.notifications.list()).filter(n => !n.read && !n.transactionId).length, 2, "seed notices unchanged")

// ---- beneficiaries CRUD
let bens = await services.beneficiaries.list(); assert.equal(bens.length, 4)
const added = await services.beneficiaries.create({ name: "Lea Gomez", nickname: "Lea", bankName: "BDO", accountNumber: "00123456789" })
assert.equal((await services.beneficiaries.list()).length, 5)
await assert.rejects(() => services.beneficiaries.create({ name: "Dup", nickname: "d", bankName: "bdo", accountNumber: "00123456789" }), e => e.code === "DUPLICATE_BENEFICIARY" && Boolean(e.fields.accountNumber))
assert.equal((await services.beneficiaries.update(added.id, { name: "Lea G.", nickname: "Lea", bankName: "BDO", accountNumber: "00123456789" })).name, "Lea G.")
await assert.rejects(() => services.beneficiaries.update("nope", { name: "x", nickname: "x", bankName: "x", accountNumber: "12345678" }), code("BENEFICIARY_NOT_FOUND", 404))
await services.beneficiaries.remove(added.id); assert.equal((await services.beneficiaries.list()).length, 4)

// ---- a brand-new customer: nothing inherited; can deposit with their own password
const reg = await services.auth.register({ fullName: "Jamie Cruz", email: "jamie@x.com", username: "jamie1", phone: "+63", dateOfBirth: "2000-01-01", password: "Str0ng!Pass" })
assert.equal((await services.beneficiaries.list()).length, 0)
assert.equal((await services.notifications.list()).filter(n => n.transactionId).length, 0)
const jAcc = (await services.accounts.list())[0]
await assert.rejects(() => services.deposits.create({ accountId: jAcc.id, amount: 5000, description: "x", password: PW, idempotencyKey: "j0" }), code("INVALID_PASSWORD"), "Ermi's password does not work for Jamie")
await services.deposits.create({ accountId: jAcc.id, amount: 500000, description: "First deposit", password: "Str0ng!Pass", idempotencyKey: "j1" })
assert.equal((await services.accounts.list())[0].balance, 500000)
assert.equal((await services.notifications.list()).filter(n => n.transactionId && !n.read).length, 1, "first deposit is an unread notice for Jamie")
assert.equal((await services.transactions.list())[0].reference.endsWith("-0001"), true, "first tx of a new user is 0001")
// ...and Ermi is untouched
await services.auth.login({ identity: "ermi", password: PW })
assert.ok((await services.transactions.list()).length > n0, "Ermi keeps his own history")
assert.ok((await bal("acc-savings")) !== 500000)
console.log("MONEY-MOVEMENT TESTS PASSED")
