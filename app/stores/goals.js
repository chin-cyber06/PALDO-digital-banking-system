import { defineStore } from "pinia"
import { services } from "~~/services/index.js"
import { useTransactionsStore } from "./transactions"

const replace = (items, goal) => items.map((item) => (item.id === goal.id ? goal : item))

export const useGoalsStore = defineStore("goals", {
  state: () => ({ items: [], status: "idle", error: null }),
  getters: {
    isLoading: (state) => state.status === "loading",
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
    async cancel(id) {
      const goal = await services.goals.cancel(id)
      this.items = replace(this.items, goal)
      return goal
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
