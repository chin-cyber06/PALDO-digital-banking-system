import assert from "node:assert/strict"
// Run with: npm run test:logic (needs only Node; no install step)
const ROOT = process.env.PALDO_TEST_ROOT
if (!ROOT) throw new Error("Run this through `npm run test:logic` (it sets PALDO_TEST_ROOT).")
const { translate, DICTIONARIES } = await import(`${ROOT}/app/utils/i18n.js`)
const { isValidPattern, checkAmountRange } = await import(`${ROOT}/app/utils/admin.js`)
const { greetingKey } = await import(`${ROOT}/app/utils/format.js`)
const { SIDEBAR_ITEMS, MOBILE_ITEMS, ADMIN_ITEM, ADMIN_SIDEBAR_ITEMS, ADMIN_MOBILE_ITEMS, isCustomerOnlyRoute } = await import(`${ROOT}/app/utils/navigation.js`)
const en = Object.keys(DICTIONARIES.en), fil = Object.keys(DICTIONARIES.fil)
assert.deepEqual(en.filter(k => !fil.includes(k)), [], "every English key has a Filipino translation")
assert.deepEqual(fil.filter(k => !en.includes(k)), [], "no stray Filipino keys")
assert.ok(en.every(k => DICTIONARIES.en[k].trim() && DICTIONARIES.fil[k].trim()), "no empty strings")
for (const k of en) { // placeholders must match between languages
  const ph = s => (s.match(/\{\w+\}/g) ?? []).sort().join()
  assert.equal(ph(DICTIONARIES.en[k]), ph(DICTIONARIES.fil[k]), `placeholders differ for ${k}`)
}
assert.equal(translate("en", "nav.home"), "Home"); assert.equal(translate("fil", "nav.history"), "Kasaysayan")
assert.equal(translate("fil", "profile.memberSince", { date: "Hunyo 2025" }), "Miyembro mula Hunyo 2025")
assert.equal(translate("en", "about.text", { version: "1.2" }), "PALDO v1.2 · Secure digital banking for everyday goals.")
assert.equal(translate("en", "profile.memberSince"), "Member since {date}", "missing param leaves the placeholder")
assert.equal(translate("xx", "nav.home"), "Home", "unknown language falls back to English")
assert.equal(translate("fil", "no.such.key"), "no.such.key", "unknown key returns the key")
// every nav item has a translation key that exists
for (const item of [...SIDEBAR_ITEMS, ...MOBILE_ITEMS, ADMIN_ITEM, ...ADMIN_SIDEBAR_ITEMS, ...ADMIN_MOBILE_ITEMS]) assert.ok(en.includes(item.tKey), item.tKey)
// role-based navigation: admins get only admin pages (+ profile); no customer money screens
assert.deepEqual(ADMIN_SIDEBAR_ITEMS.map(i => i.to), ["/admin", "/admin/billers", "/admin/categories"])
assert.deepEqual(ADMIN_MOBILE_ITEMS.map(i => i.to), ["/admin", "/admin/billers", "/admin/categories", "/settings"])
assert.ok([...ADMIN_SIDEBAR_ITEMS, ...ADMIN_MOBILE_ITEMS].every(i => !isCustomerOnlyRoute(i.to)), "admin nav never points at customer-only pages")
assert.ok([...SIDEBAR_ITEMS, ...MOBILE_ITEMS].filter(i => i.to !== "/settings").every(i => isCustomerOnlyRoute(i.to)), "every customer nav item is customer-only")
for (const path of ["/", "/accounts", "/goals", "/transfer", "/bills/x"]) assert.equal(isCustomerOnlyRoute(path), true, path)
for (const path of ["/admin", "/admin/billers", "/settings", "/login", "/accountsx", "/nope"]) assert.equal(isCustomerOnlyRoute(path), false, path)
// only the current page is highlighted: Admin Dashboard is not active on /admin/categories
const { isActivePath } = await import(`${ROOT}/app/utils/navigation.js`)
for (const [path, active] of [["/admin", "/admin"], ["/admin/billers", "/admin/billers"], ["/admin/categories", "/admin/categories"]])
  assert.deepEqual(ADMIN_SIDEBAR_ITEMS.filter(i => isActivePath(path, i.to, i.exact)).map(i => i.to), [active], path)
assert.equal(isActivePath("/settings", "/settings"), true); assert.equal(isActivePath("/accounts/x", "/accounts"), true, "customer sub-pages still highlight")
assert.equal(greetingKey(new Date(2026, 0, 1, 8)), "greeting.morning"); assert.equal(greetingKey(new Date(2026, 0, 1, 13)), "greeting.afternoon"); assert.equal(greetingKey(new Date(2026, 0, 1, 21)), "greeting.evening")
// admin helpers
assert.ok(isValidPattern("^\\d{10}$")); assert.ok(!isValidPattern("([")); assert.ok(!isValidPattern("")); assert.ok(!isValidPattern("   "))
let r = checkAmountRange("0", "10000"); assert.deepEqual([r.min, r.max, Object.keys(r.errors).length], [0, 1000000, 0])
r = checkAmountRange("", "500.5"); assert.deepEqual([r.min, r.max, Object.keys(r.errors).length], [0, 50050, 0], "blank min means 0")
assert.ok(checkAmountRange("100", "50").errors.maxAmount); assert.ok(checkAmountRange("1.234", "50").errors.minAmount); assert.ok(checkAmountRange("0", "0").errors.maxAmount); assert.ok(checkAmountRange("0", "abc").errors.maxAmount)
assert.deepEqual(Object.keys(checkAmountRange("50", "50").errors), [], "max equal to min is allowed")
console.log("I18N + ADMIN HELPER TESTS PASSED")
