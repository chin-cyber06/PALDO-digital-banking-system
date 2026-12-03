import { toCentavos } from "~/utils/money.js"

export function isValidPattern(pattern) {
  if (!String(pattern ?? "").trim()) return false
  try {
    new RegExp(pattern)
    return true
  } catch {
    return false
  }
}

/** Min may be 0; max must be > 0 and not below min. Returns centavos when valid. */
export function checkAmountRange(minText, maxText) {
  const errors = {}
  const min = toCentavos(minText === "" ? "0" : minText)
  const max = toCentavos(maxText)
  if (!Number.isFinite(min)) errors.minAmount = "Enter a valid minimum (up to 2 decimals)."
  if (!Number.isFinite(max) || max <= 0) errors.maxAmount = "Enter a maximum amount greater than ₱0.00."
  else if (Number.isFinite(min) && max < min) errors.maxAmount = "Maximum can’t be below the minimum."
  return { errors, min, max }
}
