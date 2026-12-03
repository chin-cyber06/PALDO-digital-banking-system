import { request } from "./http.js"
import { toApiAmount } from "~~/shared/money.js"
import { fromApiTransaction } from "./adapters/transactions.js"

// PROPOSED: POST /accounts/:id/deposit. `password` re-authenticates the customer.
// `method` and `funding_detail` are informational (the ERD keeps deposits in `transactions` only).
export const depositsService = {
  async create({ accountId, amount, description, method, fundingDetail, idempotencyKey, password }) {
    const raw = await request(`/accounts/${accountId}/deposit`, {
      method: "POST",
      headers: idempotencyKey ? { "Idempotency-Key": idempotencyKey } : undefined,
      body: { amount: toApiAmount(amount), description, method, funding_detail: fundingDetail || null, password },
    })
    return fromApiTransaction(raw.transaction ?? raw)
  },
}
