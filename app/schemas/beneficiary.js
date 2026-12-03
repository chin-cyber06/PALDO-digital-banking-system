import { z } from "zod"
import { FIELD_LIMITS, SAME_BANK } from "~~/shared/constants.js"

export const beneficiarySchema = z
  .object({
    name: z.string().trim().min(1, "Name is required.").max(FIELD_LIMITS.fullName, "Name is too long."),
    nickname: z.string().trim().min(1, "Nickname is required.").max(50, "Nickname is too long."),
    bankName: z.string().trim().min(1, "Bank name is required.").max(50, "Bank name is too long."),
    accountNumber: z.string().regex(/^\d{8,16}$/, "Enter an account number with 8–16 digits."),
  })
  .superRefine((value, ctx) => {
    if (value.bankName.toLowerCase() === SAME_BANK.toLowerCase() && value.accountNumber.length !== FIELD_LIMITS.accountNumber)
      ctx.addIssue({ code: "custom", path: ["accountNumber"], message: `PALDO accounts have ${FIELD_LIMITS.accountNumber} digits.` })
  })
