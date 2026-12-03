import { delay } from "../delay.js"
import { once, postTransaction } from "./ledger.js"
import { readAccounts } from "./accounts.mock.js"
import { loadCollection, saveCollection } from "../db.js"
import { ApiError } from "~~/shared/errors.js"
import { FEES, SAME_BANK } from "~~/shared/constants.js"
import { MOCK } from "~~/config/app.js"

export const transfersMock = {
  async create({ sourceAccountId, recipient, amount, note, otp, idempotencyKey }) {
    await delay(900)
    if (otp !== MOCK.otp)
      throw new ApiError({ status: 422, code: "INVALID_OTP", message: "That code isn’t right.", fields: { otp: "Incorrect code. Try again." } })

    const source = readAccounts().find((account) => account.id === sourceAccountId)
    if (source && recipient.accountNumber === source.accountNumber)
      throw new ApiError({ status: 422, code: "SAME_ACCOUNT", message: "You can’t transfer to the same account." })

    const internal = recipient.bank === SAME_BANK
    const fee = internal ? FEES.internalTransfer : FEES.externalTransfer
    // Demo rule: this amount, or an account ending in 0000, is declined by the "bank".
    const declined = amount === MOCK.failAmountCentavos || recipient.accountNumber.endsWith(MOCK.failAccountSuffix)
    const ownTarget = readAccounts().find((account) => account.accountNumber === recipient.accountNumber)

    return once(idempotencyKey, () => {
      const transaction = postTransaction({
        accountId: sourceAccountId,
        type: "transfer",
        direction: "debit",
        amount,
        fee,
        description: recipient.name || "Transfer",
        status: declined ? "failed" : "completed",
        creditAccountId: ownTarget?.id,
        detail: {
          recipientName: recipient.name,
          recipientAccount: recipient.accountNumber,
          recipientBank: recipient.bank,
          recipientAccountId: recipient.accountId ?? ownTarget?.id,
          note: note || undefined,
        },
      })
      // Another customer's PALDO account (not one of ours) gets the money too.
      if (!declined && internal && recipient.accountId && !ownTarget) {
        const balances = loadCollection("recipient_balances", {})
        saveCollection("recipient_balances", { ...balances, [recipient.accountId]: (balances[recipient.accountId] ?? 0) + amount })
      }
      return transaction
    })
  },
}
