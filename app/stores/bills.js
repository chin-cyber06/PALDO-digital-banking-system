import { defineStore } from "pinia"
import { services } from "~~/services/index.js"
import { useTransactionsStore } from "./transactions"

// Categories and billers come from the (admin-managed) catalogue, never hardcoded in pages.
export const useBillsStore = defineStore("bills", {
  state: () => ({ categories: [], billers: [], status: "idle", error: null }),
  getters: {
    isLoading: (state) => state.status === "loading",
    byId: (state) => (id) => state.billers.find((biller) => biller.id === id),
    billersFor: (state) => (categoryId) => state.billers.filter((biller) => biller.categoryId === categoryId),
    categoryOf: (state) => (id) => state.categories.find((category) => category.id === id),
  },
  actions: {
    async fetchAll() {
      this.status = "loading"
      this.error = null
      try {
        const [categories, billers] = await Promise.all([services.bills.categories(), services.bills.billers()])
        this.categories = categories
        this.billers = billers
        this.status = "success"
      } catch (error) {
        this.error = error.message
        this.status = "error"
      }
    },
    /** Throws ApiError (with .fields) for the form to display. Returns the new transaction. */
    pay(payload) {
      return useTransactionsStore().record(services.bills.pay(payload))
    },
  },
})
