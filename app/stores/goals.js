import { defineStore } from "pinia"
import { services } from "~~/services/index.js"
import { useAccountsStore } from "./accounts"
import { useNotificationsStore } from "./notifications"
import { useTransactionsStore } from "./transactions"

const replace = (items, goal) => items.map((item) => (item.id === goal.id ? goal : item))

export const useGoalsStore = defineStore("goals", {
  state: () => ({ items: [], status: "idle", error: null, cancellingIds: [] }),
  getters: {
    isLoading: (state) => state.status === "loading",
    isCancelling: (state) => (id) => state.cancellingIds.includes(id),
    byId: (state) => (id) => state.items.find((goal) => goal.id === id),
    activeItems: (state) => state.items.filter((goal) => goal.status === "active"),
    forAccount: (state) => (accountId) => state.items.filter((goal) => goal.accountId === accountId),
  },
  actions: {
    async fetchAll() {
      this.status = "loading"
      this.error = null
      try {
        this.items = await services.goals.list()
        this.status = "success"
      } catch (error) {
        this.error = error.message
        this.status = "error"
      }
    },
    // The writes below throw ApiError (with .fields) so forms can show field errors.
    async create(input) {
      const goal = await services.goals.create(input)
      this.items = [...this.items, goal]
      return goal
    },
    async update(id, input) {
      const goal = await services.goals.update(id, input)
      this.items = replace(this.items, goal)
      return goal
    },
    /**
     * Cancels a goal. The server returns the saved money to the goal's linked account, so after
     * the request SUCCEEDS the affected stores are refreshed (balances, history, notifications).
     * If the request fails, it throws and nothing is changed. A second call for the same goal
     * while one is in flight is ignored (resolves null).
     * Resolves { goal, refundedAmount (centavos, the amount saved before cancelling), accountId }.
     */
    async cancel(id) {
      if (this.cancellingIds.includes(id)) return null
      const before = this.byId(id)
      this.cancellingIds = [...this.cancellingIds, id]
      try {
        const goal = await services.goals.cancel(id)
        this.items = replace(this.items, goal)
        // Only reached on success. Each fetchAll handles its own errors.
        await Promise.all([
          this.fetchAll(),
          useAccountsStore().fetchAll(),
          useTransactionsStore().fetchAll(),
          useNotificationsStore().fetchAll(),
        ])
        return { goal: this.byId(id) ?? goal, refundedAmount: before?.savedAmount ?? 0, accountId: before?.accountId ?? goal.accountId }
      } finally {
        this.cancellingIds = this.cancellingIds.filter((item) => item !== id)
      }
    },
    /** Adds money to a goal. Resolves { transaction, goal, completed } where `completed` = just reached its target. */
    async contribute(payload) {
      const wasCompleted = this.byId(payload.goalId)?.status === "completed"
      const transaction = await useTransactionsStore().record(services.goals.contribute(payload))
      await this.fetchAll()
      const goal = this.byId(payload.goalId)
      return { transaction, goal, completed: !wasCompleted && goal?.status === "completed" }
    },
  },
})
