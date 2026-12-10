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

// Administrators only get the admin area (+ their own profile). Customer money screens are hidden.
export const ADMIN_SIDEBAR_ITEMS = [
  { to: "/admin", icon: "home", label: "Admin Dashboard", tKey: "nav.admin", exact: true }, // exact: /admin/billers is a different page
  { to: "/admin/billers", icon: "bills", label: "Billers", tKey: "nav.adminBillers" },
  { to: "/admin/categories", icon: "more", label: "Categories", tKey: "nav.adminCategories" },
]
export const ADMIN_MOBILE_ITEMS = [
  ...ADMIN_SIDEBAR_ITEMS,
  { to: "/settings", icon: "user", label: "Profile", tKey: "nav.profile" },
]
/** Pages that only make sense for customers. Admins are sent to /admin instead. */
export const CUSTOMER_ONLY_ROUTES = ["/", "/accounts", "/history", "/deposit", "/withdraw", "/transfer", "/beneficiaries", "/bills", "/goals", "/design"]
export const isCustomerOnlyRoute = (path) => CUSTOMER_ONLY_ROUTES.some((route) => (route === "/" ? path === "/" : path === route || path.startsWith(`${route}/`)))

export const MOBILE_ITEMS = [
  { to: "/", icon: "home", label: "Home", tKey: "nav.home" },
  { to: "/history", icon: "history", label: "History", tKey: "nav.history" },
  { to: "/transfer", icon: "transfer", label: "Transfer", tKey: "nav.transfer", center: true },
  { to: "/bills", icon: "bills", label: "Bills", tKey: "nav.bills" },
  { to: "/settings", icon: "user", label: "Profile", tKey: "nav.profile" },
]

/** `exact` items (Home, Admin Dashboard) are active only on their own page, not on sub-pages. */
export const isActivePath = (current, to, exact = false) => (exact || to === "/" ? current === to : current === to || current.startsWith(`${to}/`))
export const isMoneyRoute = (to) => MONEY_ROUTES.some((route) => isActivePath(to, route))

/** Only allow same-site relative redirects (prevents open-redirect after login). */
export const safeRedirect = (value) => (typeof value === "string" && value.startsWith("/") && !value.startsWith("//") ? value : "/")
