// Re-exported from shared/ so services/mocks and the UI use identical money logic.
export { BALANCE_MASK, formatMoney, toCentavos, fromCentavos, toApiAmount } from "~~/shared/money.js"

/** Keep only digits and one decimal point, with at most 2 decimals, while the user types. */
export function sanitizeAmountInput(value) {
  const cleaned = String(value ?? "").replace(/[^\d.]/g, "")
  const [whole, ...rest] = cleaned.split(".")
  return rest.length ? `${whole}.${rest.join("").slice(0, 2)}` : whole
}

/** Integer centavos -> text for an amount input: 120050 -> "1200.5", 4000000 -> "40000". */
export const centavosToInput = (centavos) => ((Number(centavos) || 0) / 100).toFixed(2).replace(/\.00$/, "").replace(/(\.\d)0$/, "$1")
