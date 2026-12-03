export function getInitials(fullName = "") {
  const parts = fullName.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return "?"
  return `${parts[0][0]}${parts.length > 1 ? parts[parts.length - 1][0] : ""}`.toUpperCase()
}

/** Masked account number for general display; full number only in secure details. */
export const maskAccountNumber = (accountNumber = "") => `•••• ${String(accountNumber).slice(-4)}`

export const formatDate = (iso, options = { month: "short", day: "numeric", year: "numeric" }) =>
  new Date(iso).toLocaleDateString("en-PH", options)

export const formatDateTime = (iso) => new Date(iso).toLocaleString("en-PH")


export function timeAgo(iso) {
  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
  if (minutes < 1) return "Just now"
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} hr ago`
  if (hours < 48) return "Yesterday"
  return formatDate(iso, { month: "short", day: "numeric" })
}


const cap = (text = "") => text.charAt(0).toUpperCase() + text.slice(1)
/** "Savings • 1234" */
export const accountLabel = (account) => (account ? `${cap(account.accountType)} • ${String(account.accountNumber).slice(-4)}` : "Account")

/** i18n key for the time-of-day greeting. */
export const greetingKey = (date = new Date()) => {
  const hour = date.getHours()
  return hour < 12 ? "greeting.morning" : hour < 18 ? "greeting.afternoon" : "greeting.evening"
}
