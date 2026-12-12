// Username editing: what the real service sends, how errors are read, and the demo-mode guard.
import assert from "node:assert/strict"
const ROOT = process.env.PALDO_TEST_ROOT
if (!ROOT) throw new Error("Run this through `npm run test:logic` (it sets PALDO_TEST_ROOT).")

const store = new Map()
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k), clear: () => store.clear() }
Object.defineProperty(globalThis.localStorage, "length", { get: () => store.size })
globalThis.sessionStorage = globalThis.localStorage

const { services, configureServices } = await import(`${ROOT}/services/index.js`)
const { configureHttp } = await import(`${ROOT}/services/http.js`)

// ---- REAL service against a fake backend
configureServices({ useMocks: false })
let sent, reply
globalThis.$fetch = async (path, options) => {
  sent = { path, method: options.method, body: options.body }
  if (reply.error) throw Object.assign(new Error("fail"), { response: { status: reply.status }, data: reply.error })
  return { data: reply.data }
}
configureHttp({ baseURL: "https://api.paldo.test/v1", getToken: () => "tok", onUnauthorized: () => {} })
const apiUser = (username) => ({ user_id: 1, full_name: "Ermi Cagadas", email: "ermi@gmail.com", username, phone: "+63", role: "customer", status: "active", created_at: "2025-06-12T08:00:00.000Z" })
const base = { fullName: "Ermi Cagadas", email: "ermi@gmail.com", phone: "+63", dateOfBirth: "", address: "" }

// username is sent only when provided, and the returned user (new username) becomes the model
reply = { data: apiUser("ermi2026") }
const updated = await services.profile.update({ ...base, username: "ermi2026" })
assert.equal(sent.path, "/me"); assert.equal(sent.method, "PATCH"); assert.equal(sent.body.username, "ermi2026")
assert.equal(updated.username, "ermi2026")
reply = { data: apiUser("ermi") }
await services.profile.update(base)
assert.ok(!("username" in sent.body), "unchanged username is not sent")

// error shapes: the proposed envelope with fields, and a plain NestJS-style message
reply = { status: 409, error: { error: { code: "VALIDATION_ERROR", message: "Username already taken.", fields: { username: "Username already taken." } } } }
await assert.rejects(() => services.profile.update({ ...base, username: "sofia" }), (e) => e.status === 409 && e.fields.username === "Username already taken.")
reply = { status: 409, error: { statusCode: 409, message: "Username already taken", error: "Conflict" } }
await assert.rejects(() => services.profile.update({ ...base, username: "sofia" }), (e) => e.status === 409 && e.message === "Username already taken" && !e.fields)
reply = { status: 400, error: { statusCode: 400, message: ["username must match /^[a-zA-Z0-9]{4,20}$/ regular expression"], error: "Bad Request" } }
await assert.rejects(() => services.profile.update({ ...base, username: "a b" }), (e) => e.status === 400 && typeof e.message === "string" && e.message.startsWith("username must"))

// ---- DEMO mode: refuses to rename instead of pretending it saved
configureServices({ useMocks: true })
await services.auth.login({ identity: "ermi", password: "Ermi@2005" })
await assert.rejects(() => services.profile.update({ ...base, fullName: "Ermi C.", username: "ermi2026" }), (e) => e.status === 422 && /demo mode/.test(e.fields.username))
const unchanged = await services.profile.update({ ...base, fullName: "Ermi C." })
assert.equal(unchanged.username, "ermi"); assert.equal(unchanged.fullName, "Ermi C.")
assert.equal((await services.auth.login({ identity: "ermi", password: "Ermi@2005" })).user.username, "ermi", "nothing was renamed")

console.log("USERNAME EDIT TESTS PASSED")
