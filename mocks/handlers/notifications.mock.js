import seed from "../data/notifications.json"
import { loadCollection, saveCollection } from "../db.js"
import { delay } from "../delay.js"
import { formatMoney } from "~~/shared/money.js"
import { readTransactions } from "./transactions.mock.js"

// Notifications = static account notices + notices derived from recent transactions.
// Read state lives in one list of ids; transactions created after the anchor time are unread.
const anchor = () => {
  const stored = loadCollection("notification_anchor", null)
  if (stored) return stored
  const now = Date.now()
  saveCollection("notification_anchor", now)
  return now
}
const readIds = () => loadCollection("notification_reads", [])

const build = () => {
  const base = anchor()
  const reads = new Set(readIds())
  const fixed = seed.map(({ minutesAgo, read, ...item }) => ({
    ...item,
    createdAt: new Date(base - minutesAgo * 60000).toISOString(),
    read: read || reads.has(item.id),
  }))
  const derived = readTransactions()
    .filter((t) => ["completed", "failed"].includes(t.status))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 4)
    .map((t) => {
      const id = `transaction-${t.id}`
      return {
        id,
        title: t.status === "completed" ? "Transaction completed" : "Transaction failed",
        description: `${t.description} · ${formatMoney(t.amount)}`,
        icon: t.status === "failed" ? "close" : "check",
        createdAt: t.updatedAt,
        read: new Date(t.createdAt).getTime() <= base || reads.has(id),
        transactionId: t.id,
      }
    })
  return [...derived, ...fixed].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

const markRead = (ids) => saveCollection("notification_reads", [...new Set([...readIds(), ...ids])])

export const notificationsMock = {
  async list() {
    await delay(450)
    return build()
  },
  async markRead(ids) {
    await delay(100)
    markRead(ids)
  },
  async markAllRead() {
    await delay(150)
    markRead(build().map((item) => item.id))
  },
}
