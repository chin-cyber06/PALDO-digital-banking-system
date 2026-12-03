import { defineStore } from "pinia"
import { services } from "~~/services/index.js"

export const useBeneficiariesStore = defineStore("beneficiaries", {
  state: () => ({ items: [], status: "idle", error: null }),
  getters: {
    isLoading: (state) => state.status === "loading",
    byId: (state) => (id) => state.items.find((item) => item.id === id),
    hasAccount: (state) => (bankName, accountNumber) =>
      state.items.some((item) => item.accountNumber === accountNumber && item.bankName.toLowerCase() === bankName.toLowerCase()),
  },
  actions: {
    async fetchAll() {
      this.status = "loading"
      this.error = null
      try {
        this.items = await services.beneficiaries.list()
        this.status = "success"
      } catch (error) {
        this.error = error.message
        this.status = "error"
      }
    },
    // add/update/remove throw ApiError so forms can show field errors.
    async add(input) {
      const created = await services.beneficiaries.create(input)
      this.items = [...this.items, created]
      return created
    },
    async update(id, input) {
      const updated = await services.beneficiaries.update(id, input)
      this.items = this.items.map((item) => (item.id === id ? updated : item))
      return updated
    },
    async remove(id) {
      await services.beneficiaries.remove(id)
      this.items = this.items.filter((item) => item.id !== id)
    },
  },
})
