import { buildSeedTransactions } from "../data/transactions.seed.js"
import { loadCollection, saveCollection } from "../db.js"
import { delay } from "../delay.js"
import { ApiError } from "~~/shared/errors.js"

const KEY = "transactions"

export const readTransactions = () => {
  const stored = loadCollection(KEY, null)
  if (stored) return stored
  const fresh = buildSeedTransactions()
  saveCollection(KEY, fresh)
  // Seeded history counts as "already seen"; only newer transactions become unread notifications.
  saveCollection("notification_anchor", Date.now())
  return fresh
}
export const writeTransactions = (items) => saveCollection(KEY, items)

const newestFirst = (items) => [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt))

export const transactionsMock = {
  async list() {
    await delay(500)
    return newestFirst(readTransactions())
  },
  async get(id) {
    await delay(200)
    const found = readTransactions().find((item) => item.id === id)
    if (!found) throw new ApiError({ status: 404, code: "TRANSACTION_NOT_FOUND", message: "Transaction not found." })
    return found
  },
}
