import { request } from "./http.js"
import { toApiAmount } from "~~/shared/money.js"
import { fromApiTransaction } from "./adapters/transactions.js"

// PROPOSED: POST /accounts/:id/withdraw
export const withdrawalsService = {
  async create({ accountId, amount, description, idempotencyKey, password }) {
    const raw = await request(`/accounts/${accountId}/withdraw`, {
      method: "POST",
      headers: idempotencyKey ? { "Idempotency-Key": idempotencyKey } : undefined,
      body: { amount: toApiAmount(amount), description, password },
    })
    return fromApiTransaction(raw.transaction ?? raw)
  },
}
