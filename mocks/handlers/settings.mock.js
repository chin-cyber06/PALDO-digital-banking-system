import { loadCollection, saveCollection } from "../db.js"
import { delay } from "../delay.js"

// Frontend models (camelCase). `null` in userSettings means "never set": keep the local choice.
const DEFAULTS = {
  notification_prefs: { email: true, sms: false, push: true, transactionAlerts: true, billReminders: true, promotions: false },
  security_settings: { twoFactor: true, biometric: false, loginAlerts: true },
  user_settings: { theme: null, language: null, balanceHidden: null },
}
const merge = (key, patch = {}) => {
  const next = { ...loadCollection(key, DEFAULTS[key]), ...patch }
  saveCollection(key, next)
  return next
}
const read = (key) => loadCollection(key, DEFAULTS[key])

export const settingsMock = {
  async getNotificationPrefs() { await delay(250); return read("notification_prefs") },
  async updateNotificationPrefs(patch) { await delay(200); return merge("notification_prefs", patch) },
  async getSecurity() { await delay(250); return read("security_settings") },
  async updateSecurity(patch) { await delay(200); return merge("security_settings", patch) },
  async getUserSettings() { await delay(200); return read("user_settings") },
  async updateUserSettings(patch) { await delay(150); return merge("user_settings", patch) },
}
