import { request } from "./http.js"
import { fromApiUser } from "./adapters/auth.js"

// PROPOSED: PATCH /me (profile) and POST /me/change-password (both in the handoff route list).
export const profileService = {
  async update({ fullName, email, phone, dateOfBirth, address }) {
    return fromApiUser(await request("/me", { method: "PATCH", body: { full_name: fullName, email, phone, date_of_birth: dateOfBirth || null, address: address || null } }))
  },
  async changePassword({ currentPassword, newPassword }) {
    const raw = await request("/me/change-password", { method: "POST", body: { current_password: currentPassword, new_password: newPassword } })
    return { lastPasswordChange: raw?.last_password_change ?? new Date().toISOString() }
  },
}
