import { z } from "zod"
import { GOAL_COLORS } from "~~/shared/constants.js"
import { amountSchema } from "./common.js"
import { isFutureDate } from "~/utils/goals.js"

export const goalSchema = z.object({
  name: z.string().trim().min(1, "Goal name is required.").max(60, "Goal name can be up to 60 characters."),
  accountId: z.union([z.string().min(1, "Choose a linked account."), z.number()]),
  targetAmount: amountSchema,
  targetDate: z.string().min(1, "Choose a target date.").refine((value) => isFutureDate(value), "Pick a date after today."),
  iconColor: z.enum(GOAL_COLORS),
})

export const contributionSchema = z.object({ amount: amountSchema })
