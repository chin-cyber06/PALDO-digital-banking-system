import usersSeed from "../data/users.json"
import { getMockNamespace, loadGlobal, saveGlobal } from "../db.js"

// The mock "users table": sample users (users.json) + users who registered in this browser.
// Edits (profile, password) are stored as OVERRIDES layered on top, so the JSON fixtures stay untouched.
export const registeredUsers = () => loadGlobal("users", [])
export const addRegisteredUser = (record) => saveGlobal("users", [...registeredUsers(), record])

const overrides = () => loadGlobal("user_overrides", {})
export function saveOverride(username, patch) {
  const all = overrides()
  const key = username.toLowerCase()
  saveGlobal("user_overrides", { ...all, [key]: { ...(all[key] ?? {}), ...patch } })
}
const merge = (user) => ({ ...user, ...(overrides()[user.username.toLowerCase()] ?? {}) })

export const allUsers = () => [...usersSeed, ...registeredUsers()].map(merge)
export const findUser = (identity) => {
  const key = String(identity ?? "").trim().toLowerCase()
  return allUsers().find((user) => user.username.toLowerCase() === key || user.email.toLowerCase() === key)
}
export const currentRecord = () => findUser(getMockNamespace())
export const isSeedUser = (username) => usersSeed.some((user) => user.username.toLowerCase() === String(username).toLowerCase())

// Never let credentials leave the mock: the app only ever sees the public profile.
export const toPublicUser = ({ password, passwordHash, ...user }) => user

// ---- password hashing (demo) ----
const fnv = (text) => {
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193) >>> 0
  return hash.toString(16)
}
export async function hashPassword(username, password) {
  const input = `paldo-demo:${username.toLowerCase()}:${password}`
  const subtle = globalThis.crypto?.subtle // only available on https:// or localhost
  if (!subtle) return `fnv:${fnv(input)}` // non-cryptographic fallback, demo only
  const digest = await subtle.digest("SHA-256", new TextEncoder().encode(input))
  return `sha256:${[...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("")}`
}
export async function verifyPassword(record, password) {
  if (record.passwordHash) return record.passwordHash === (await hashPassword(record.username, password))
  return typeof record.password === "string" && record.password === password
}
