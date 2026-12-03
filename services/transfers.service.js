import { request } from "./http.js"
import { toApiAmount } from "~~/shared/money.js"
import { fromApiTransaction } from "./adapters/transactions.js"

// PROPOSED: POST /transfers. `otp` is the 6-digit code; how it is issued (e.g. POST /transfers/otp)
// is still to be agreed with the backend team.
export const transfersService = {
  async create({ sourceAccountId, recipient, amount, note, otp, idempotencyKey }) {
    const raw = await request("/transfers", {
      method: "POST",
      headers: idempotencyKey ? { "Idempotency-Key": idempotencyKey } : undefined,
      body: {
        source_account_id: sourceAccountId,
        recipient_name: recipient.name,
        recipient_account: recipient.accountNumber,
        recipient_bank: recipient.bank,
        recipient_account_id: recipient.accountId ?? null,
        amount: toApiAmount(amount),
        note: note || null,
        otp,
      },
    })
    return fromApiTransaction(raw.transaction ?? raw)
  },
}
