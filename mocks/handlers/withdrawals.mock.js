import { delay } from "../delay.js"
import { once, postTransaction } from "./ledger.js"
import { verifyCurrentPassword } from "./auth.mock.js"
import { FEES } from "~~/shared/constants.js"

export const withdrawalsMock = {
  async create({ accountId, amount, description, idempotencyKey, password }) {
    await delay(800)
    await verifyCurrentPassword(password)
    return once(idempotencyKey, () =>
      postTransaction({ accountId, type: "withdrawal", direction: "debit", amount, fee: FEES.withdrawal, description }),
    )
  },
}
