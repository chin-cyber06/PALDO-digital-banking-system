import { z } from "zod"
import { FIELD_LIMITS, OTP_LENGTH } from "~~/shared/constants.js"
import { amountSchema, noteSchema } from "./common.js"

const description = z.string().trim().min(1, "Description is required.").max(100, "Description can be up to 100 characters.")

export const withdrawalSchema = z.object({ amount: amountSchema, description })

export const depositSchema = z.object({
  amount: amountSchema,
  description,
  method: z.enum(["bank", "card", "cash"], { errorMap: () => ({ message: "Choose a deposit method." }) }),
  fundingDetail: z.string().trim().optional(),
})

/** Deposit validation that reports every problem at once (including the method-specific detail). */
export function validateDeposit(values) {
  const result = depositSchema.safeParse(values)
  const errors = {}
  if (!result.success) for (const issue of result.error.issues) errors[issue.path.join(".")] ??= issue.message
  const detail = (values.fundingDetail ?? "").trim()
  if (values.method === "bank" && !detail) errors.fundingDetail = "Enter the external funding bank."
  if (values.method === "card" && !/^\d{4}$/.test(detail)) errors.fundingDetail = "Enter the last 4 digits of the funding card."
  return { success: !Object.keys(errors).length, data: result.success ? result.data : undefined, errors }
}

export const transferAmountSchema = z.object({ amount: amountSchema, note: noteSchema })

export const externalRecipientSchema = z.object({
  name: z.string().trim().min(1, "Recipient name is required.").max(FIELD_LIMITS.fullName, "Name is too long."),
  bank: z.string().trim().min(1, "Bank name is required.").max(50, "Bank name is too long."),
  account: z.string().regex(/^\d{8,16}$/, "Enter an account number with 8–16 digits."),
})

export const otpSchema = z.string().regex(new RegExp(`^\\d{${OTP_LENGTH}}$`), `Enter the ${OTP_LENGTH}-digit code.`)
