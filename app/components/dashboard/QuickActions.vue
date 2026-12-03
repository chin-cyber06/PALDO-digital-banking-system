<script setup>
import { useUiStore } from "~/stores/ui"
import { isMoneyRoute } from "~/utils/navigation.js"

const ui = useUiStore()
const actions = [
  { icon: "plus", label: "Deposit", to: "/deposit" },
  { icon: "card", label: "Withdraw", to: "/withdraw" },
  { icon: "transfer", label: "Send money", to: "/transfer" },
  { icon: "bills", label: "Pay bills", to: "/bills" },
  { icon: "goals", label: "Add to Goal", to: "/goals?contribute=1" },
  { icon: "user", label: "Beneficiaries", to: "/beneficiaries" },
  { icon: "history", label: "History", to: "/history" },
]
// Anything that moves or targets money locks while offline.
const needsConnection = (to) => isMoneyRoute(to.split("?")[0]) || to === "/beneficiaries"
const blocked = (a) => !ui.online && needsConnection(a.to)
</script>

<template>
  <BaseCard class="quick-card">
    <small>QUICK ACTIONS</small>
    <div class="quick-grid">
      <template v-for="a in actions" :key="a.to">
        <span v-if="blocked(a)" class="quick-item disabled" aria-disabled="true" :title="`${a.label} (unavailable offline)`">
          <span><AppIcon :name="a.icon" /></span><strong>{{ a.label }}</strong>
        </span>
        <NuxtLink v-else :to="a.to" class="quick-item">
          <span><AppIcon :name="a.icon" /></span><strong>{{ a.label }}</strong>
        </NuxtLink>
      </template>
    </div>
  </BaseCard>
</template>
