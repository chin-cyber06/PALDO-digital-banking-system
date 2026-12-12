<script setup>
import { computed, onMounted, ref } from "vue"
import { useT } from "~/composables/useT.js"
import { useLogout } from "~/composables/useLogout.js"
import { useAccountsStore } from "~/stores/accounts"
import { useSessionStore } from "~/stores/session"
import { useSettingsStore } from "~/stores/settings"
import { getInitials } from "~/utils/format.js"

const route = useRoute()
const session = useSessionStore()
const accounts = useAccountsStore()
const settings = useSettingsStore()
const logout = useLogout()
const t = useT()

const customerOnlyTabs = ["accounts", "notifications"] // balances and transaction alerts: not for admins
const tabs = [
  ["profile", "user"], ["accounts", "card"], ["notifications", "bell"],
  ["security", "settings"], ["preferences", "moon"], ["about", "more"],
].filter(([key]) => !(session.isAdmin && customerOnlyTabs.includes(key)))
// resolveComponent() needs literal names so Nuxt can find (and lazy-load) each tab
const components = {
  profile: resolveComponent("ProfileTab"),
  accounts: resolveComponent("AccountsTab"),
  notifications: resolveComponent("NotificationsTab"),
  security: resolveComponent("SecurityTab"),
  preferences: resolveComponent("PreferencesTab"),
  about: resolveComponent("AboutTab"),
}

// ?tab=security deep-links to a tab (and opens it directly on mobile)
const requested = String(route.query.tab ?? "")
const tab = ref(tabs.some(([key]) => key === requested) ? requested : "profile")
const mobileDetail = ref(Boolean(requested))
const logoutOpen = ref(false)
const current = computed(() => components[tab.value])

onMounted(() => {
  settings.fetchAll()
  if (!session.isAdmin && !accounts.items.length) accounts.fetchAll()
})

function open(key) {
  tab.value = key
  mobileDetail.value = true
  window.scrollTo({ top: 0, behavior: "smooth" })
}
</script>

<template>
  <div class="page settings-page" :class="{ 'settings-detail-open': mobileDetail }">
    <header class="page-heading">
      <div><p>{{ t("settings.eyebrow") }}</p><h1>{{ t("settings.title") }}</h1><span>{{ t("settings.subtitle") }}</span></div>
    </header>

    <div class="settings-layout">
      <BaseCard class="settings-nav">
        <div class="profile-mini">
          <div role="img" :aria-label="`${session.user?.fullName ?? ''} initials`">{{ getInitials(session.user?.fullName) }}</div>
          <strong>{{ session.user?.fullName }}</strong>
          <small>{{ session.user?.email }}</small>
        </div>
        <button v-for="([key, icon], index) in tabs" :key="key" type="button" class="settings-tab" :class="{ active: tab === key, first: index === 0, last: index === tabs.length - 1 }" :aria-current="tab === key ? 'page' : undefined" @click="open(key)">
          <AppIcon :name="icon" />
          <span class="settings-nav-copy"><strong>{{ t(`tab.${key}`) }}</strong><small>{{ t(`tab.${key}.desc`) }}</small></span>
          <span class="chev" aria-hidden="true">›</span>
        </button>
        <button type="button" class="settings-tab logout-btn" @click="logoutOpen = true"><AppIcon name="arrow" />{{ t("settings.logout") }}</button>
      </BaseCard>

      <BaseCard class="settings-content">
        <button type="button" class="mobile-settings-back" @click="mobileDetail = false"><AppIcon name="arrow" /><span>{{ t("settings.back") }}</span></button>
        <component :is="current" />
      </BaseCard>
    </div>

    <BaseButton variant="danger" class="mobile-settings-logout" :arrow="false" @click="logoutOpen = true">{{ t("settings.logout") }}</BaseButton>

    <BaseModal v-if="logoutOpen" :title="t('logout.title')" @close="logoutOpen = false">
      <p>{{ t("logout.text") }}</p>
      <div class="modal-actions">
        <BaseButton variant="secondary" @click="logoutOpen = false">{{ t("common.cancel") }}</BaseButton>
        <BaseButton variant="danger" @click="logoutOpen = false; logout()">{{ t("settings.logout") }}</BaseButton>
      </div>
    </BaseModal>
  </div>
</template>
