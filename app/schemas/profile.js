import { z } from "zod"
import { FIELD_LIMITS } from "~~/shared/constants.js"
import { emailSchema } from "./common.js"
import { STRONG_PASSWORD, isAdult, usernameSchema } from "./auth.js"

export const profileSchema = z.object({
  username: usernameSchema,
  fullName: z.string().trim().min(1, "Full name is required.").max(FIELD_LIMITS.fullName, `Full name can be up to ${FIELD_LIMITS.fullName} characters.`),
  email: emailSchema,
  phone: z.string().trim().min(1, "Phone number is required.").max(FIELD_LIMITS.phone, `Phone can be up to ${FIELD_LIMITS.phone} characters.`),
  dateOfBirth: z.string().refine((value) => value === "" || isAdult(value), "You must be at least 18 years old."),
  address: z.string().trim().max(200, "Address is too long."),
})

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password."),
  newPassword: z.string().regex(STRONG_PASSWORD, "Weak password. Complete all four requirements."),
  confirm: z.string().min(1, "Confirm your new password."),
})

/** Reports every problem at once, including mismatch and "same as current". */
export function validateChangePassword(values) {
  const result = changePasswordSchema.safeParse(values)
  const errors = {}
  if (!result.success) for (const issue of result.error.issues) errors[issue.path.join(".")] ??= issue.message
  if (!errors.confirm && values.newPassword !== values.confirm) errors.confirm = "Passwords don't match."
  if (!errors.newPassword && values.newPassword === values.currentPassword) errors.newPassword = "Choose a password different from your current one."
  return { success: !Object.keys(errors).length, data: result.success ? result.data : undefined, errors }
}
