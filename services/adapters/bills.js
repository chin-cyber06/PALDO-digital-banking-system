const centavos = (value) => Math.round(Number(value ?? 0) * 100)

export const fromApiCategory = (raw) => ({ id: raw.category_id ?? raw.id, name: raw.name, icon: raw.icon ?? "₱" })

// PROPOSED: reference_pattern is a regular-expression source string; amounts are decimal pesos.
export const fromApiBiller = (raw) => ({
  id: raw.biller_id ?? raw.id,
  categoryId: raw.category_id,
  category: raw.category_name ?? raw.category ?? "",
  name: raw.name,
  referenceLabel: raw.reference_label,
  referencePattern: raw.reference_pattern,
  minAmount: centavos(raw.min_amount),
  maxAmount: centavos(raw.max_amount),
  status: raw.status,
})
