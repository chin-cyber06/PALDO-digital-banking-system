import { delay } from "../delay.js"
import { once, postTransaction } from "./ledger.js"
import { verifyCurrentPassword } from "./auth.mock.js"

export const depositsMock = {
  async create({ accountId, amount, description, idempotencyKey, password }) {
    await delay(800)
    await verifyCurrentPassword(password)
    // method / fundingDetail are informational: the ERD stores deposits as a transactions row only.
    return once(idempotencyKey, () => postTransaction({ accountId, type: "deposit", direction: "credit", amount, description }))
  },
}
