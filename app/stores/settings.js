import { defineStore } from "pinia"
import { services } from "~~/services/index.js"

// Notification preferences, security toggles and login sessions (Profile & Settings).
export const useSettingsStore = defineStore("settings", {
  state: () => ({ notificationPrefs: null, security: null, sessions: [], status: "idle", error: null }),
  getters: {
    isLoading: (state) => state.status === "loading",
    otherActiveSessions: (state) => state.sessions.filter((s) => !s.current && s.status === "active"),
  },
  actions: {
    async fetchAll() {
      this.status = "loading"
      this.error = null
      try {
        const [notificationPrefs, security, sessions] = await Promise.all([
          services.settings.getNotificationPrefs(),
          services.settings.getSecurity(),
          services.sessions.list(),
        ])
        Object.assign(this, { notificationPrefs, security, sessions, status: "success" })
      } catch (error) {
        this.error = error.message
        this.status = "error"
      }
    },
    // Toggles update instantly and roll back if saving fails.
    async setNotificationPref(key, value) {
      const previous = this.notificationPrefs[key]
      this.notificationPrefs = { ...this.notificationPrefs, [key]: value }
      try {
        this.notificationPrefs = await services.settings.updateNotificationPrefs({ [key]: value })
      } catch (error) {
        this.notificationPrefs = { ...this.notificationPrefs, [key]: previous }
        throw error
      }
    },
    async setSecurity(key, value) {
      const previous = this.security[key]
      this.security = { ...this.security, [key]: value }
      try {
        this.security = await services.settings.updateSecurity({ [key]: value })
      } catch (error) {
        this.security = { ...this.security, [key]: previous }
        throw error
      }
    },
    /** Mock-only: restores the signed-in sample user's data. The caller reloads the app afterwards. */
    resetSampleData() {
      return services.devtools.resetData()
    },
    async revokeSession(id) {
      await services.sessions.revoke(id)
      this.sessions = this.sessions.map((s) => (s.id === id ? { ...s, status: "revoked" } : s))
    },
    async revokeOthers() {
      const result = await services.sessions.revokeOthers()
      this.sessions = this.sessions.map((s) => (!s.current && s.status === "active" ? { ...s, status: "revoked" } : s))
      return result
    },
  },
})
