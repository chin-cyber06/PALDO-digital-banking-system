<script setup>
import { computed } from "vue"
import { useSessionStore } from "~/stores/session"
import { useUiStore } from "~/stores/ui"
import { useT } from "~/composables/useT.js"
import { ADMIN_MOBILE_ITEMS, MOBILE_ITEMS, isActivePath, isMoneyRoute } from "~/utils/navigation.js"

const route = useRoute()
const ui = useUiStore()
const session = useSessionStore()
const items = computed(() => (session.isAdmin ? ADMIN_MOBILE_ITEMS : MOBILE_ITEMS))
const t = useT()
</script>

<template>
  <nav class="mobile-nav" aria-label="Main">
    <NavItem v-for="item in items" :key="item.to" :to="item.to" :icon="item.icon" :label="t(item.tKey)" :center="item.center" :active="isActivePath(route.path, item.to, item.exact)" :disabled="!ui.online && isMoneyRoute(item.to)" />
  </nav>
</template>
