import { request } from "./http.js"
import { fromApiTransaction } from "./adapters/transactions.js"

// PROPOSED. Phase 3 loads the full list and filters in the browser. The backend can add
// pagination/filter query params (page, type, status, q, account_id) without UI changes
// beyond the History page.
export const transactionsService = {
  async list(params = {}) {
    const rows = await request("/transactions", { query: params })
    return rows.map(fromApiTransaction)
  },
  async get(id) {
    return fromApiTransaction(await request(`/transactions/${id}`))
  },
}
