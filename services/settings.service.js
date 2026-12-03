import { request } from "./http.js"
import {
  fromApiNotificationPrefs, fromApiSecurity, fromApiUserSettings,
  toApiNotificationPrefs, toApiSecurity, toApiUserSettings,
} from "./adapters/settings.js"

// PROPOSED (handoff routes): /me/notification-preferences, /me/security, /me/settings (GET + PATCH).
export const settingsService = {
  async getNotificationPrefs() { return fromApiNotificationPrefs(await request("/me/notification-preferences")) },
  async updateNotificationPrefs(patch) { return fromApiNotificationPrefs(await request("/me/notification-preferences", { method: "PATCH", body: toApiNotificationPrefs(patch) })) },
  async getSecurity() { return fromApiSecurity(await request("/me/security")) },
  async updateSecurity(patch) { return fromApiSecurity(await request("/me/security", { method: "PATCH", body: toApiSecurity(patch) })) },
  async getUserSettings() { return fromApiUserSettings(await request("/me/settings")) },
  async updateUserSettings(patch) { return fromApiUserSettings(await request("/me/settings", { method: "PATCH", body: toApiUserSettings(patch) })) },
}
