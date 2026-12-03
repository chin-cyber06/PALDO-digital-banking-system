// Single source of truth for navigation (sidebar + mobile tab bar).
// Pages that move money are disabled while offline.
export const MONEY_ROUTES = ["/deposit", "/withdraw", "/transfer", "/bills", "/goals"]

export const SIDEBAR_ITEMS = [
  { to: "/", icon: "home", label: "Home", tKey: "nav.home" },
  { to: "/accounts", icon: "card", label: "Accounts", tKey: "nav.accounts" },
  { to: "/transfer", icon: "transfer", label: "Transfer", tKey: "nav.transfer" },
  { to: "/bills", icon: "bills", label: "Bills", tKey: "nav.bills" },
  { to: "/goals", icon: "goals", label: "Savings", tKey: "nav.goals" },
  { to: "/history", icon: "history", label: "History", tKey: "nav.history" },
]
export const ADMIN_ITEM = { to: "/admin", icon: "settings", label: "Admin Dashboard", tKey: "nav.admin" }

export const MOBILE_ITEMS = [
  { to: "/", icon: "home", label: "Home", tKey: "nav.home" },
  { to: "/history", icon: "history", label: "History", tKey: "nav.history" },
  { to: "/transfer", icon: "transfer", label: "Transfer", tKey: "nav.transfer", center: true },
  { to: "/bills", icon: "bills", label: "Bills", tKey: "nav.bills" },
  { to: "/settings", icon: "user", label: "Profile", tKey: "nav.profile" },
]

export const isActivePath = (current, to) => (to === "/" ? current === "/" : current === to || current.startsWith(`${to}/`))
export const isMoneyRoute = (to) => MONEY_ROUTES.some((route) => isActivePath(to, route))

/** Only allow same-site relative redirects (prevents open-redirect after login). */
export const safeRedirect = (value) => (typeof value === "string" && value.startsWith("/") && !value.startsWith("//") ? value : "/")
