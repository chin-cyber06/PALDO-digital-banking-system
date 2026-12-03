import { request } from "./http.js"
import { fromApiDeviceSession } from "./adapters/sessions.js"

// GET /sessions and DELETE /sessions/:id are in the handoff. "Log out all other devices" is a NEW
// proposal (DELETE /sessions?exclude_current=true); the UI could also loop over DELETE /sessions/:id.
export const sessionsService = {
  async list() { return (await request("/sessions")).map(fromApiDeviceSession) },
  async revoke(id) { await request(`/sessions/${id}`, { method: "DELETE" }) },
  async revokeOthers() {
    const raw = await request("/sessions", { method: "DELETE", query: { exclude_current: true } })
    return { revoked: raw?.revoked ?? 0 }
  },
}
