import categoriesSeed from "../data/bill-categories.json"
import billersSeed from "../data/billers.json"
import { loadGlobal, saveGlobal } from "../db.js"
import { delay } from "../delay.js"
import { once, postTransaction } from "./ledger.js"
import { ApiError } from "~~/shared/errors.js"
import { formatMoney } from "~~/shared/money.js"

// Billers and categories are GLOBAL (shared by every customer) because the admin manages them.
export const readCategories = () => loadGlobal("bill_categories", categoriesSeed)
export const writeCategories = (items) => saveGlobal("bill_categories", items)
export const readBillers = () => loadGlobal("billers", billersSeed)
export const writeBillers = (items) => saveGlobal("billers", items)

const withCategoryName = (biller) => ({ ...biller, category: readCategories().find((c) => c.id === biller.categoryId)?.name ?? "" })

export const billsMock = {
  async categories() {
    await delay(300)
    return readCategories()
  },
  async billers(categoryId) {
    await delay(300)
    return readBillers().filter((b) => !categoryId || b.categoryId === categoryId).map(withCategoryName)
  },
  async pay({ billerId, accountId, accountReference, amount, idempotencyKey }) {
    await delay(900)
    const biller = readBillers().map(withCategoryName).find((b) => b.id === billerId)
    if (!biller) throw new ApiError({ status: 404, code: "BILLER_NOT_FOUND", message: "Biller not found." })
    if (biller.status !== "active")
      throw new ApiError({ status: 409, code: "BILLER_UNAVAILABLE", message: `${biller.name} is currently unavailable.` })

    const fields = {}
    let matches = false
    try { matches = new RegExp(biller.referencePattern).test(accountReference ?? "") } catch { /* bad pattern from admin: reject */ }
    if (!matches) fields.accountReference = `Enter a valid ${biller.referenceLabel.toLowerCase()}.`
    if (!Number.isInteger(amount) || amount < biller.minAmount || amount > biller.maxAmount)
      fields.amount = `Amount must be between ${formatMoney(biller.minAmount)} and ${formatMoney(biller.maxAmount)}.`
    if (Object.keys(fields).length)
      throw new ApiError({ status: 422, code: "VALIDATION_ERROR", message: "Please review the highlighted fields.", fields })

    return once(idempotencyKey, () =>
      postTransaction({
        accountId,
        type: "bill_payment",
        direction: "debit",
        amount,
        description: biller.name,
        detail: { biller: biller.name, billCategory: biller.category, accountReference },
      }),
    )
  },
}
