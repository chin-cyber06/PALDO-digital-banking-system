import { defineStore } from "pinia"
import { services } from "~~/services/index.js"
import { useAccountsStore } from "./accounts"
import { useNotificationsStore } from "./notifications"

export const useTransactionsStore = defineStore("transactions", {
  state: () => ({
    items: [], // newest first
    status: "idle",
    error: null,
    selectedId: null, // transaction shown in the receipt drawer
    selectedExtra: null, // fetched when the id isn't in `items`
  }),
  getters: {
    isLoading: (state) => state.status === "loading",
    isEmpty: (state) => state.status === "success" && state.items.length === 0,
    selected: (state) => state.items.find((t) => t.id === state.selectedId) ?? state.selectedExtra,
    forAccount: (state) => (accountId) => state.items.filter((t) => t.accountId === accountId),
  },
  actions: {
    async fetchAll() {
      this.status = "loading"
      this.error = null
      try {
        this.items = await services.transactions.list()
        this.status = "success"
      } catch (error) {
        this.error = error.message
        this.status = "error"
      }
    },
    openReceipt(transaction) {
      this.selectedId = transaction.id
      this.selectedExtra = transaction
    },
    async openById(id) {
      if (this.status === "idle") await this.fetchAll()
      const found = this.items.find((t) => t.id === id)
      if (found) return this.openReceipt(found)
      try {
        this.openReceipt(await services.transactions.get(id))
      } catch {
        /* transaction no longer exists: nothing to show */
      }
    },
    // ---- money movement. All throw ApiError so the flow can show field/banner errors. ----
    deposit(payload) {
      return this.record(services.deposits.create(payload))
    },
    withdraw(payload) {
      return this.record(services.withdrawals.create(payload))
    },
    transfer(payload) {
      return this.record(services.transfers.create(payload))
    },
    /** Adds the new transaction to history, then refreshes balances and notifications. */
    async record(request) {
      const transaction = await request
      this.items = [transaction, ...this.items.filter((t) => t.id !== transaction.id)]
      useAccountsStore().fetchAll()
      useNotificationsStore().fetchAll()
      return transaction
    },
    closeReceipt() {
      this.selectedId = null
      this.selectedExtra = null
    },
  },
})
