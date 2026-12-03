import { useSessionStore } from "~/stores/session"
import { useUiStore } from "~/stores/ui"
import { useAccountsStore } from "~/stores/accounts"
import { useNotificationsStore } from "~/stores/notifications"
import { useTransactionsStore } from "~/stores/transactions"
import { useGoalsStore } from "~/stores/goals"
import { useBeneficiariesStore } from "~/stores/beneficiaries"
import { useBillsStore } from "~/stores/bills"
import { useSettingsStore } from "~/stores/settings"
import { useAdminStore } from "~/stores/admin"

/** Returns a function that ends the session, clears user data and returns to /login. */
export function useLogout() {
  const session = useSessionStore()
  const ui = useUiStore()
  return async () => {
    await session.logout()
    useAccountsStore().$reset()
    useNotificationsStore().$reset()
    useTransactionsStore().$reset()
    useGoalsStore().$reset()
    useBeneficiariesStore().$reset()
    useBillsStore().$reset()
    useSettingsStore().$reset()
    useAdminStore().$reset()
    ui.notify("You’re logged out. Your current session was revoked.")
    await navigateTo("/login")
  }
}
