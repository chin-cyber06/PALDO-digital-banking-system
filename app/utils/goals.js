const DAY = 86400000

/** YYYY-MM-DD for tomorrow (earliest allowed goal date). */
export const tomorrowISO = (now = new Date()) => new Date(now.getTime() + DAY).toISOString().slice(0, 10)

/** True when `value` (YYYY-MM-DD) is strictly after today. */
export function isFutureDate(value, now = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value ?? "")) return false
  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return false
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return date.getTime() > today.getTime()
}

export function goalProgress(goal, now = new Date()) {
  const percent = goal.targetAmount > 0 ? Math.min(100, Math.round((goal.savedAmount / goal.targetAmount) * 100)) : 0
  const daysLeft = Math.max(0, Math.ceil((new Date(`${goal.targetDate}T00:00:00`).getTime() - now.getTime()) / DAY))
  return { percent, daysLeft, remaining: Math.max(0, goal.targetAmount - goal.savedAmount) }
}

/** Overall progress across goals that are not cancelled (saved / target). */
export function goalsSummary(goals) {
  const live = goals.filter((goal) => goal.status !== "cancelled")
  const target = live.reduce((sum, goal) => sum + goal.targetAmount, 0)
  const saved = live.reduce((sum, goal) => sum + goal.savedAmount, 0)
  return {
    totalSaved: goals.reduce((sum, goal) => sum + goal.savedAmount, 0), // includes cancelled: that money was already set aside
    percent: target ? Math.min(100, Math.round((saved / target) * 100)) : 0,
    active: goals.filter((goal) => goal.status === "active").length,
    completed: goals.filter((goal) => goal.status === "completed").length,
  }
}
