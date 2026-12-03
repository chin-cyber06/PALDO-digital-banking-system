import { loadCollection, saveCollection } from "../db.js"
import { delay } from "../delay.js"
import { ApiError } from "~~/shared/errors.js"

const DAY = 86400000
const iso = (ms) => new Date(ms).toISOString()
const seed = () => {
  const now = Date.now()
  return [
    { id: "session-windows", device: "Chrome on Windows", ip: "112.198.42.17", createdAt: iso(now - 2 * DAY), expiresAt: iso(now + 28 * DAY), status: "active" },
    { id: "session-android", device: "Android phone", ip: "49.145.81.32", createdAt: iso(now - 5 * DAY), expiresAt: iso(now + 25 * DAY), status: "active" },
    { id: "session-mac", device: "Safari on Mac", ip: "103.12.88.4", createdAt: iso(now - 20 * DAY), expiresAt: iso(now + 10 * DAY), status: "revoked" },
  ]
}
export const readSessions = () => {
  const stored = loadCollection("sessions", null)
  if (stored) return stored
  const fresh = seed()
  saveCollection("sessions", fresh)
  return fresh
}
export const writeSessions = (items) => saveCollection("sessions", items)
const currentId = () => loadCollection("current_session", null)

/** Called on login/register: records this browser as the current session. */
export function createSession(device) {
  const id = `session-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`
  const now = Date.now()
  writeSessions([{ id, device, ip: "127.0.0.1", createdAt: iso(now), expiresAt: iso(now + 30 * DAY), status: "active" }, ...readSessions()])
  saveCollection("current_session", id)
  return id
}
export function endCurrentSession() {
  const id = currentId()
  if (id) writeSessions(readSessions().map((s) => (s.id === id ? { ...s, status: "revoked" } : s)))
}

export const sessionsMock = {
  async list() {
    await delay(350)
    const current = currentId()
    return readSessions()
      .map((s) => ({ ...s, current: s.id === current }))
      .sort((a, b) => Number(b.current) - Number(a.current) || b.createdAt.localeCompare(a.createdAt))
  },
  async revoke(id) {
    await delay(300)
    if (id === currentId()) throw new ApiError({ status: 422, code: "CURRENT_SESSION", message: "Use Log out to end this session." })
    const items = readSessions()
    if (!items.some((s) => s.id === id)) throw new ApiError({ status: 404, code: "SESSION_NOT_FOUND", message: "Session not found." })
    writeSessions(items.map((s) => (s.id === id ? { ...s, status: "revoked" } : s)))
  },
  async revokeOthers() {
    await delay(400)
    const current = currentId()
    let count = 0
    writeSessions(readSessions().map((s) => (s.id !== current && s.status === "active" ? (count++, { ...s, status: "revoked" }) : s)))
    return { revoked: count }
  },
}
