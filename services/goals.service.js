import { request } from "./http.js"
import { toApiAmount } from "~~/shared/money.js"
import { fromApiGoal } from "./adapters/goals.js"
import { fromApiTransaction } from "./adapters/transactions.js"

const toApiGoal = (input) => ({
  name: input.name,
  account_id: input.accountId,
  target_amount: toApiAmount(input.targetAmount),
  target_date: input.targetDate,
  icon_color: input.iconColor,
})

// PROPOSED (handoff routes): GET/POST /savings-goals, GET/PATCH /savings-goals/:id,
// POST /savings-goals/:id/contributions. Cancelling is PATCH { status: "cancelled" }.
export const goalsService = {
  async list() {
    return (await request("/savings-goals")).map(fromApiGoal)
  },
  async create(input) {
    return fromApiGoal(await request("/savings-goals", { method: "POST", body: toApiGoal(input) }))
  },
  async update(id, input) {
    return fromApiGoal(await request(`/savings-goals/${id}`, { method: "PATCH", body: toApiGoal(input) }))
  },
  async cancel(id) {
    return fromApiGoal(await request(`/savings-goals/${id}`, { method: "PATCH", body: { status: "cancelled" } }))
  },
  async contribute({ goalId, accountId, amount, idempotencyKey }) {
    const raw = await request(`/savings-goals/${goalId}/contributions`, {
      method: "POST",
      headers: idempotencyKey ? { "Idempotency-Key": idempotencyKey } : undefined,
      body: { account_id: accountId, amount: toApiAmount(amount) },
    })
    return fromApiTransaction(raw.transaction ?? raw)
  },
}
