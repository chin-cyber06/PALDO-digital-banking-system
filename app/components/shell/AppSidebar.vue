<script setup>
import { computed } from "vue"
import { useSessionStore } from "~/stores/session"
import { useUiStore } from "~/stores/ui"
import { useT } from "~/composables/useT.js"
import { ADMIN_SIDEBAR_ITEMS, SIDEBAR_ITEMS, isActivePath, isMoneyRoute } from "~/utils/navigation.js"
import { APP_VERSION, TAGLINE } from "~~/config/app.js"

const route = useRoute()
const session = useSessionStore()
const ui = useUiStore()
const t = useT()
const items = computed(() => (session.isAdmin ? ADMIN_SIDEBAR_ITEMS : SIDEBAR_ITEMS))
</script>

<template>
  <aside class="sidebar" :class="{ collapsed: ui.sidebarCollapsed }">
    <PaldoLogo />
    <nav aria-label="Main">
      <NavItem v-for="item in items" :key="item.to" :to="item.to" :icon="item.icon" :label="t(item.tKey)" :active="isActivePath(route.path, item.to, item.exact)" :disabled="!ui.online && isMoneyRoute(item.to)" />
    </nav>
    <div class="sidebar-bottom">
      <NavItem to="/settings" icon="user" :label="t('nav.profile')" :active="isActivePath(route.path, '/settings')" />
      <small>PALDO v{{ APP_VERSION }} • Secure banking</small>
      <p class="sidebar-tagline">{{ TAGLINE }}</p>
    </div>
  </aside>
</template>
