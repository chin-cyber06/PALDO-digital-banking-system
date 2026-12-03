const centavos = (value) => Math.round(Number(value ?? 0) * 100)

// PROPOSED: backend computes saved_amount from completed goal_contributions.
export const fromApiGoal = (raw) => ({
  id: raw.goal_id ?? raw.id,
  name: raw.name,
  accountId: raw.account_id,
  targetAmount: centavos(raw.target_amount),
  savedAmount: centavos(raw.saved_amount),
  targetDate: raw.target_date,
  iconColor: raw.icon_color ?? "red",
  status: raw.status,
})
