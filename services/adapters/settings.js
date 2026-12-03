// PROPOSED snake_case <-> frontend camelCase. `null` theme/language/balanceHidden = "never set".
export const fromApiNotificationPrefs = (raw) => ({
  email: Boolean(raw.email_enabled), sms: Boolean(raw.sms_enabled), push: Boolean(raw.push_enabled),
  transactionAlerts: Boolean(raw.transaction_alerts), billReminders: Boolean(raw.bill_reminders), promotions: Boolean(raw.promotions),
})
export const toApiNotificationPrefs = (p) => {
  const map = { email: "email_enabled", sms: "sms_enabled", push: "push_enabled", transactionAlerts: "transaction_alerts", billReminders: "bill_reminders", promotions: "promotions" }
  return Object.fromEntries(Object.entries(p).map(([key, value]) => [map[key], value]))
}
export const fromApiSecurity = (raw) => ({ twoFactor: Boolean(raw.two_factor), biometric: Boolean(raw.biometric), loginAlerts: Boolean(raw.login_alerts) })
export const toApiSecurity = (p) => {
  const map = { twoFactor: "two_factor", biometric: "biometric", loginAlerts: "login_alerts" }
  return Object.fromEntries(Object.entries(p).map(([key, value]) => [map[key], value]))
}
export const fromApiUserSettings = (raw) => ({ theme: raw.theme ?? null, language: raw.language ?? null, balanceHidden: raw.balance_hidden ?? null })
export const toApiUserSettings = (p) => ({ theme: p.theme, language: p.language, balance_hidden: p.balanceHidden })
