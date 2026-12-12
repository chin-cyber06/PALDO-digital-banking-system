import { delay } from "../delay.js"
import { ApiError } from "~~/shared/errors.js"
import { FIELD_LIMITS } from "~~/shared/constants.js"
import { allUsers, currentRecord, hashPassword, saveOverride, toPublicUser, verifyPassword } from "./users.js"

const STRONG = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/
const invalid = (fields, message = "Please review the highlighted fields.", status = 422, code = "VALIDATION_ERROR") =>
  new ApiError({ status, code, message, fields })
const me = () => {
  const record = currentRecord()
  if (!record) throw new ApiError({ status: 401, code: "UNAUTHENTICATED", message: "Your session has expired. Please log in again." })
  return record
}

export const profileMock = {
  /**
   * Demo mode cannot rename a user (the mock keys its data, sessions and password hashes by
   * username), so a username change is refused with a clear error instead of pretending to save.
   * Everything else can be edited. With a real backend this is handled by PATCH /me.
   */
  async update(patch) {
    await delay(500)
    const record = me()
    const fields = {}
    if (patch.username !== undefined && patch.username !== record.username)
      fields.username = "Changing the username isn’t available in demo mode."
    const fullName = String(patch.fullName ?? "").trim()
    const email = String(patch.email ?? "").trim()
    const phone = String(patch.phone ?? "").trim()
    if (!fullName || fullName.length > FIELD_LIMITS.fullName) fields.fullName = "Enter your full name."
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > FIELD_LIMITS.email) fields.email = "Enter a valid email address."
    else if (allUsers().some((u) => u.username !== record.username && u.email.toLowerCase() === email.toLowerCase())) fields.email = "Email already taken."
    if (!phone || phone.length > FIELD_LIMITS.phone) fields.phone = "Enter a valid phone number."
    if (Object.keys(fields).length) throw invalid(fields)
    saveOverride(record.username, { fullName, email, phone, dateOfBirth: patch.dateOfBirth || undefined, address: patch.address?.trim() || undefined })
    return toPublicUser(currentRecord())
  },

  /** Replaces the stored credential, so the NEW password is what works at the next login. */
  async changePassword({ currentPassword, newPassword }) {
    await delay(700)
    const record = me()
    if (!(await verifyPassword(record, currentPassword ?? "")))
      throw invalid({ currentPassword: "Incorrect password." }, "Incorrect password.", 422, "INVALID_PASSWORD")
    if (!STRONG.test(newPassword ?? ""))
      throw invalid({ newPassword: "Weak password. Complete all four requirements." })
    if (newPassword === currentPassword)
      throw invalid({ newPassword: "Choose a password different from your current one." })
    const lastPasswordChange = new Date().toISOString()
    saveOverride(record.username, { passwordHash: await hashPassword(record.username, newPassword), lastPasswordChange })
    return { lastPasswordChange }
  },
}
