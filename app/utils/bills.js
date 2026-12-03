import { formatMoney, toCentavos } from "~/utils/money.js"

/** Does `reference` satisfy the biller's rule? A bad pattern from the admin never crashes the page. */
export function referenceMatches(biller, reference) {
  try {
    return new RegExp(biller.referencePattern).test(reference ?? "")
  } catch {
    return false
  }
}

/** Validates the "Details" step of a bill payment. Money is integer centavos. */
export function validateBillDetails({ biller, reference, amountText, balance }) {
  const errors = {}
  const trimmed = (reference ?? "").trim()
  if (!referenceMatches(biller, trimmed)) errors.reference = `Enter a valid ${biller.referenceLabel.toLowerCase()}.`
  const cents = toCentavos(amountText)
  if (!Number.isFinite(cents)) errors.amount = "Enter a valid amount (up to 2 decimals)."
  else if (cents < biller.minAmount || cents > biller.maxAmount)
    errors.amount = `Amount must be between ${formatMoney(biller.minAmount)} and ${formatMoney(biller.maxAmount)}.`
  else if (balance !== undefined && cents > balance) errors.amount = "Insufficient funds in the selected account."
  return { ok: !Object.keys(errors).length, errors, cents, reference: trimmed }
}
