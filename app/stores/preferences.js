import { defineStore } from "pinia"
import { services } from "~~/services/index.js"
import { STORAGE_KEYS } from "~~/config/app.js"
import { useSessionStore } from "./session"

const read = (key, fallback) => {
  try {
    return localStorage.getItem(key) ?? fallback
  } catch {
    return fallback
  }
}
const write = (key, value) => {
  try {
    localStorage.setItem(key, String(value))
  } catch {
    /* ignore */
  }
}

// Theme, language and balance visibility. Persisted in localStorage using the
// same keys as the original prototype.
export const usePreferencesStore = defineStore("preferences", {
  state: () => ({
    themeMode: "light", // "light" | "dark"
    language: "en", // "en" | "fil"
    balanceHidden: false,
    hydrated: false,
  }),
  getters: {
    isDark: (state) => state.themeMode === "dark",
  },
  actions: {
    hydrate() {
      this.themeMode = read(STORAGE_KEYS.theme, "light") === "dark" ? "dark" : "light"
      this.language = read(STORAGE_KEYS.language, "en") === "fil" ? "fil" : "en"
      this.balanceHidden = read(STORAGE_KEYS.balanceHidden, "false") === "true"
      this.hydrated = true
      this.applyToDocument()
    },
    applyToDocument() {
      if (typeof document === "undefined") return
      const root = document.documentElement
      root.classList.toggle("dark", this.isDark)
      root.style.colorScheme = this.isDark ? "dark" : "light"
      root.lang = this.language
    },
    /**
     * After login / session restore. THEME: the theme on screen always wins and is saved to the
     * account (a server value must never flip the screen right after login, and a theme picked
     * on the login page could not be saved before signing in). Language and balance visibility:
     * the account's saved choices win (null = never set, keep the local one).
     */
    async syncFromServer() {
      try {
        const saved = await services.settings.getUserSettings()
        if (saved.theme !== this.themeMode) this.push()
        if (saved.language) { this.language = saved.language === "fil" ? "fil" : "en"; write(STORAGE_KEYS.language, this.language) }
        if (saved.balanceHidden !== null) { this.balanceHidden = Boolean(saved.balanceHidden); write(STORAGE_KEYS.balanceHidden, this.balanceHidden) }
        this.applyToDocument()
      } catch {
        /* offline or not available: the local choices keep working */
      }
    },
    /** Saves the choices to the account (only when signed in). Failures are silent: local storage still has them. */
    push() {
      if (!useSessionStore().isAuthenticated) return
      services.settings.updateUserSettings({ theme: this.themeMode, language: this.language, balanceHidden: this.balanceHidden }).catch(() => {})
    },
    setTheme(mode) {
      this.themeMode = mode === "dark" ? "dark" : "light"
      write(STORAGE_KEYS.theme, this.themeMode)
      this.applyToDocument()
      this.push()
    },
    toggleTheme() {
      this.setTheme(this.isDark ? "light" : "dark")
    },
    setLanguage(language) {
      this.language = language === "fil" ? "fil" : "en"
      write(STORAGE_KEYS.language, this.language)
      this.applyToDocument()
      this.push()
    },
    setBalanceHidden(hidden) {
      this.balanceHidden = Boolean(hidden)
      write(STORAGE_KEYS.balanceHidden, this.balanceHidden)
      this.push()
    },
    toggleBalanceHidden() {
      this.setBalanceHidden(!this.balanceHidden)
    },
  },
})
