import { request } from "./http.js"
import { fromApiUser } from "./adapters/auth.js"

// PROPOSED: PATCH /me (profile) and POST /me/change-password (both in the handoff route list).
export const profileService = {
  /** `username` is only sent when the caller passes it (i.e. when the user actually changed it). */
  async update({ fullName, email, phone, dateOfBirth, address, username }) {
    const body = { full_name: fullName, email, phone, date_of_birth: dateOfBirth || null, address: address || null }
    if (username) body.username = username
    return fromApiUser(await request("/me", { method: "PATCH", body }))
  },
  async changePassword({ currentPassword, newPassword }) {
    const raw = await request("/me/change-password", { method: "POST", body: { current_password: currentPassword, new_password: newPassword } })
    return { lastPasswordChange: raw?.last_password_change ?? new Date().toISOString() }
  },
}
