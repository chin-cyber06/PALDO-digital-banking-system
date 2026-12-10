import goalsSeed from "../data/goals.json"
import { loadCollection, saveCollection } from "../db.js"
import { delay } from "../delay.js"
import { once, postTransaction } from "./ledger.js"
import { readAccounts } from "./accounts.mock.js"
import { readTransactions } from "./transactions.mock.js"
import { ApiError } from "~~/shared/errors.js"

const KEY = "goals"
export const readGoals = () => loadCollection(KEY, goalsSeed)
export const writeGoals = (items) => saveCollection(KEY, items)

// Saved amount = completed contributions minus completed refunds (history and goals can never
// disagree). A cancelled goal is refunded in full, so its saved amount drops to 0.
// "completed" is derived: saved >= target (and the goal wasn't cancelled).
export const withProgress = (goal) => {
  const savedAmount = readTransactions()
    .filter((t) => (t.type === "goal_contribution" || t.type === "goal_refund") && t.status === "completed" && t.detail?.goalId === goal.id)
    .reduce((sum, t) => sum + (t.type === "goal_refund" ? -t.amount : t.amount), 0)
  const status = goal.status === "cancelled" ? "cancelled" : savedAmount >= goal.targetAmount ? "completed" : "active"
  return { ...goal, savedAmount, status }
}

const invalid = (fields) => new ApiError({ status: 422, code: "VALIDATION_ERROR", message: "Please review the highlighted fields.", fields })
const find = (id) => {
  const goal = readGoals().find((item) => item.id === id)
  if (!goal) throw new ApiError({ status: 404, code: "GOAL_NOT_FOUND", message: "Goal not found." })
  return goal
}
function check(input) {
  const fields = {}
  if (!input.name?.trim()) fields.name = "Goal name is required."
  if (!Number.isInteger(input.targetAmount) || input.targetAmount <= 0) fields.targetAmount = "Enter a target amount greater than ₱0.00."
  if (!input.targetDate) fields.targetDate = "Choose a target date."
  if (!readAccounts().some((a) => a.id === input.accountId)) fields.accountId = "Choose a linked account."
  if (Object.keys(fields).length) throw invalid(fields)
}
const pick = ({ name, accountId, targetAmount, targetDate, iconColor }) => ({ name: name.trim(), accountId, targetAmount, targetDate, iconColor: iconColor ?? "red" })

export const goalsMock = {
  async list() {
    await delay(400)
    return readGoals().map(withProgress)
  },
  async create(input) {
    await delay(500)
    check(input)
    const goal = { id: `goal-${Date.now().toString(36)}`, ...pick(input), status: "active" }
    writeGoals([...readGoals(), goal])
    return withProgress(goal)
  },
  async update(id, input) {
    await delay(500)
    const existing = find(id)
    check(input)
    const updated = { ...existing, ...pick(input) }
    writeGoals(readGoals().map((goal) => (goal.id === id ? updated : goal)))
    return withProgress(updated)
  },
  /**
   * Cancels a goal and returns what was saved to the goal's linked account, as ONE step:
   * if the refund can't be posted (e.g. the account is frozen) nothing changes and it throws.
   * A goal that is already cancelled is rejected, so the refund can never be paid twice.
   */
  async cancel(id) {
    await delay(400)
    const existing = find(id)
    if (existing.status === "cancelled")
      throw new ApiError({ status: 409, code: "GOAL_NOT_ACTIVE", message: "This goal is already cancelled." })
    const current = withProgress(existing)
    if (current.savedAmount > 0)
      postTransaction({
        accountId: existing.accountId,
        type: "goal_refund",
        direction: "credit",
        amount: current.savedAmount,
        description: `${existing.name} refund`,
        detail: { goalName: existing.name, goalId: existing.id },
      })
    const cancelled = { ...existing, status: "cancelled" }
    writeGoals(readGoals().map((goal) => (goal.id === id ? cancelled : goal)))
    return withProgress(cancelled)
  },
  /** Creates one transactions row (goal_contribution) linked to the goal. Returns the transaction. */
  async contribute({ goalId, accountId, amount, idempotencyKey }) {
    await delay(800)
    const goal = withProgress(find(goalId))
    if (goal.status !== "active")
      throw new ApiError({ status: 409, code: "GOAL_NOT_ACTIVE", message: `This goal is ${goal.status}, so it can't receive more money.` })
    return once(idempotencyKey, () =>
      postTransaction({
        accountId,
        type: "goal_contribution",
        direction: "debit",
        amount,
        description: goal.name,
        detail: { goalName: goal.name, goalId: goal.id },
      }),
    )
  },
}
