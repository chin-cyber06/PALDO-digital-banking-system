import { toApiAmount } from "~~/shared/money.js"

export const toApiBiller = (input) => ({
  category_id: input.categoryId,
  name: input.name,
  reference_label: input.referenceLabel,
  reference_pattern: input.referencePattern,
  min_amount: toApiAmount(input.minAmount),
  max_amount: toApiAmount(input.maxAmount),
  status: input.status,
})
export const toApiCategory = (input) => ({ name: input.name, icon: input.icon })
