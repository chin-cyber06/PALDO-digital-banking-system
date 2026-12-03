import { defineStore } from "pinia"
import { services } from "~~/services/index.js"

const upsert = (items, item) => (items.some((i) => i.id === item.id) ? items.map((i) => (i.id === item.id ? item : i)) : [...items, item])

// Admin-only: the biller catalogue customers see on the Bills page.
export const useAdminStore = defineStore("admin", {
  state: () => ({ billers: [], categories: [], status: "idle", error: null }),
  getters: {
    isLoading: (state) => state.status === "loading",
    activeBillers: (state) => state.billers.filter((b) => b.status === "active").length,
    inactiveBillers: (state) => state.billers.filter((b) => b.status !== "active").length,
  },
  actions: {
    async fetchAll() {
      this.status = "loading"
      this.error = null
      try {
        const [billers, categories] = await Promise.all([services.admin.listBillers(), services.admin.listCategories()])
        Object.assign(this, { billers, categories, status: "success" })
      } catch (error) {
        this.error = error.message
        this.status = "error"
      }
    },
    // Writes throw ApiError (with .fields) so forms can show field errors.
    async saveBiller(id, input) {
      const saved = id ? await services.admin.updateBiller(id, input) : await services.admin.createBiller(input)
      this.billers = upsert(this.billers, saved)
      return saved
    },
    async setBillerStatus(id, status) {
      const saved = await services.admin.setBillerStatus(id, status)
      this.billers = upsert(this.billers, saved)
      return saved
    },
    async saveCategory(id, input) {
      const saved = id ? await services.admin.updateCategory(id, input) : await services.admin.createCategory(input)
      this.categories = upsert(this.categories, saved)
      // a renamed category changes the name shown on its billers
      this.billers = this.billers.map((b) => (b.categoryId === saved.id ? { ...b, category: saved.name } : b))
      return saved
    },
  },
})
