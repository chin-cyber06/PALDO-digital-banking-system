import assert from "node:assert/strict"
import { installStorage } from "./helpers/storage.mjs"
// Run with: npm run test:logic (needs only Node; no install step)
const ROOT = process.env.PALDO_TEST_ROOT
if (!ROOT) throw new Error("Run this through `npm run test:logic` (it sets PALDO_TEST_ROOT).")
const store = installStorage()
const { services, configureServices } = await import(`${ROOT}/services/index.js`)
configureServices({ useMocks: true })
const bad = (code, status) => e => e.code === code && (status === undefined || e.status === status)

const s = await services.auth.login({ identity: "ermi", password: "Ermi@2005" })
assert.equal(s.user.userId, 1)
assert.equal((await services.auth.login({ identity: "ermi@gmail.com", password: "Ermi@2005" })).user.username, "ermi")
assert.equal((await services.auth.login({ identity: "sofia", password: "Sofia@2026" })).user.role, "admin")
for (const [identity, password] of [["ermi", "wrong-pass-1"], ["nobody", "Ermi@2005"], ["someone@x.com", "whatever1"], ["ermi", ""]])
  await assert.rejects(() => services.auth.login({ identity, password }), bad("INVALID_CREDENTIALS", 401))
await assert.rejects(() => services.auth.login({ identity: "locked", password: "nope-nope1" }), bad("INVALID_CREDENTIALS"))
await assert.rejects(() => services.auth.login({ identity: "locked", password: "Locked@2026" }), bad("ACCOUNT_LOCKED", 423))
await assert.rejects(() => services.auth.login({ identity: "deactivated", password: "Deact@2026" }), bad("ACCOUNT_DEACTIVATED", 403))
assert.ok(!/"password"|"passwordHash"|Ermi@2005/.test(JSON.stringify(s)), "no credentials in session")
assert.equal((await services.auth.me(s.accessToken)).username, "ermi")
await assert.rejects(() => services.auth.me("garbage"), bad("UNAUTHENTICATED", 401))
await assert.rejects(() => services.auth.me("mock.locked.abc"), bad("UNAUTHENTICATED"))

const reg = await services.auth.register({ fullName: "Jamie Cruz", email: "jamie@x.com", username: "jamie1", phone: "+63", dateOfBirth: "2000-01-01", password: "Str0ng!Pass" })
assert.equal(reg.user.userId, 5)
const saved = Object.entries(store).find(([k]) => k.includes("g_users"))[1]
assert.ok(!saved.includes("Str0ng!Pass")); assert.match(saved, /"passwordHash":"(sha256|fnv):/)
assert.equal((await services.auth.login({ identity: "JAMIE@x.com", password: "Str0ng!Pass" })).user.username, "jamie1")
await assert.rejects(() => services.auth.login({ identity: "jamie1", password: "str0ng!pass" }), bad("INVALID_CREDENTIALS"))
await assert.rejects(() => services.auth.register({ fullName: "X", email: "LOCKED@paldo.app", username: "Deactivated", phone: "1", dateOfBirth: "2000-01-01", password: "Str0ng!Pass" }), e => Boolean(e.fields?.email && e.fields?.username))
await services.auth.login({ identity: "ermi", password: "Ermi@2005" })
assert.equal((await services.transactions.list()).length, 24)
console.log("AUTH TESTS PASSED (" + (globalThis.crypto?.subtle ? "sha256" : "fnv fallback") + ")")
