import { request } from "./http.js"
import { toApiAmount } from "~~/shared/money.js"
import { fromApiBiller, fromApiCategory } from "./adapters/bills.js"
import { fromApiTransaction } from "./adapters/transactions.js"

// PROPOSED (handoff routes): GET /bill-categories, GET /billers?category_id=, POST /bill-payments
export const billsService = {
  async categories() {
    return (await request("/bill-categories")).map(fromApiCategory)
  },
  async billers(categoryId) {
    return (await request("/billers", { query: categoryId ? { category_id: categoryId } : undefined })).map(fromApiBiller)
  },
  async pay({ billerId, accountId, accountReference, amount, idempotencyKey }) {
    const raw = await request("/bill-payments", {
      method: "POST",
      headers: idempotencyKey ? { "Idempotency-Key": idempotencyKey } : undefined,
      body: { biller_id: billerId, account_id: accountId, account_reference: accountReference, amount: toApiAmount(amount) },
    })
    return fromApiTransaction(raw.transaction ?? raw)
  },
}
