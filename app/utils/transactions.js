// Pure helpers for transaction lists (unit-testable, no Vue/Nuxt imports).

export const TYPE_FILTERS = [
  ["all", "All"],
  ["deposit", "Deposits"],
  ["withdrawal", "Withdrawals"],
  ["transfer", "Transfers"],
  ["bill_payment", "Bill Payments"],
  ["goal_contribution", "Goal Contributions"],
  ["goal_refund", "Goal Refunds"],
]
export const STATUS_FILTERS = ["completed", "pending", "failed", "reversed"]

export const TYPE_LABELS = {
  deposit: "Deposit",
  withdrawal: "Withdrawal",
  transfer: "Transfer",
  bill_payment: "Bill payment",
  goal_contribution: "Goal contribution",
  goal_refund: "Goal refund",
}

const ICONS = { bill_payment: "bills", deposit: "plus", transfer: "transfer", goal_contribution: "goals", goal_refund: "goals" }
export const txIcon = (type) => ICONS[type] ?? "card"

export function filterTransactions(items, { type = "all", status = "all", search = "" } = {}) {
  const query = search.trim().toLowerCase()
  return items.filter(
    (t) =>
      (type === "all" || t.type === type) &&
      (status === "all" || t.status === status) &&
      (!query || t.description.toLowerCase().includes(query) || t.reference.toLowerCase().includes(query)),
  )
}

export const SPENDING_CATEGORIES = [
  { type: "transfer", label: "Transfers", key: "transfer" },
  { type: "bill_payment", label: "Bill payments", key: "bills" },
  { type: "goal_contribution", label: "Goal contributions", key: "goals" },
  { type: "withdrawal", label: "Withdrawals", key: "withdrawals" },
]

/**
 * Money that left the account (amount + fee) in the last `days`, by category.
 * Only completed debits count. `stops` are cumulative % for the donut chart.
 */
export function spendingByCategory(items, days, now = Date.now()) {
  const start = now - days * 86400000
  const spent = items.filter((t) => t.direction === "debit" && t.status === "completed" && new Date(t.createdAt).getTime() >= start)
  const categories = SPENDING_CATEGORIES.map((category) => ({
    ...category,
    amount: spent.filter((t) => t.type === category.type).reduce((sum, t) => sum + t.amount + t.fee, 0),
  }))
  const total = categories.reduce((sum, category) => sum + category.amount, 0)
  let cumulative = 0
  const stops = categories.map((category) => {
    cumulative += total ? (category.amount / total) * 100 : 0
    return `${cumulative}%`
  })
  return { categories, total, stops }
}

export const BILL_CATEGORIES = ["Electricity", "Water", "Internet", "Mobile Load"]

/** Completed bill payments grouped by category (always lists the four standard categories). */
export function billsByCategory(items) {
  const paid = items.filter((t) => t.type === "bill_payment" && t.status === "completed")
  const names = [...new Set([...BILL_CATEGORIES, ...paid.map((t) => t.detail?.billCategory).filter(Boolean)])]
  return names.map((name) => ({
    name,
    total: paid.filter((t) => t.detail?.billCategory === name).reduce((sum, t) => sum + t.amount, 0),
  }))
}
