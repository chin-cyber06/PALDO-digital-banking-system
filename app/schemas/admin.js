import { z } from "zod"
import { BILLER_STATUSES, CATEGORY_ICONS } from "~~/shared/constants.js"
import { checkAmountRange, isValidPattern } from "~/utils/admin.js"

export const billerSchema = z.object({
  categoryId: z.string().min(1, "Choose a category."),
  name: z.string().trim().min(1, "Biller name is required.").max(80, "Name is too long."),
  referenceLabel: z.string().trim().min(1, "Reference label is required.").max(80, "Label is too long."),
  referencePattern: z.string().trim().refine(isValidPattern, "Enter a valid pattern, e.g. ^\\d{10}$"),
  status: z.enum(BILLER_STATUSES),
})

/** Form values use text amounts; returns the API shape (integer centavos) when valid. */
export function validateBiller(values) {
  const result = billerSchema.safeParse(values)
  const errors = {}
  if (!result.success) for (const issue of result.error.issues) errors[issue.path.join(".")] ??= issue.message
  const range = checkAmountRange(values.minAmount, values.maxAmount)
  Object.assign(errors, range.errors)
  const success = !Object.keys(errors).length
  return { success, errors, data: success ? { ...result.data, minAmount: range.min, maxAmount: range.max } : undefined }
}

export const categorySchema = z.object({
  name: z.string().trim().min(1, "Category name is required.").max(40, "Name is too long."),
  icon: z.enum(CATEGORY_ICONS.map(([icon]) => icon), { errorMap: () => ({ message: "Choose an icon." }) }),
})
