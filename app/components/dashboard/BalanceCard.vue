<script setup>
import { computed } from "vue"
import { useClipboard } from "~/composables/useClipboard.js"
import { useAccountsStore } from "~/stores/accounts"
import { usePreferencesStore } from "~/stores/preferences"

const props = defineProps({ filter: { type: String, default: "all" } }) // all | savings | checking
const emit = defineEmits(["update:filter"])
const accounts = useAccountsStore()
const prefs = usePreferencesStore()
const copy = useClipboard()

const selected = computed(() => accounts.activeItems.filter((a) => props.filter === "all" || a.accountType === props.filter))
const balance = computed(() => selected.value.reduce((sum, a) => sum + a.balance, 0))
const single = computed(() => (selected.value.length === 1 ? selected.value[0] : null))
const cap = (text) => text.charAt(0).toUpperCase() + text.slice(1)

const label = computed(() => (props.filter === "all" ? "Total available balance" : `${cap(props.filter)} available balance`))
const caption = computed(() => {
  if (!selected.value.length) return "No available account for this selection"
  if (balance.value === 0) return "This account is ready for a deposit"
  return single.value ? `${cap(single.value.accountType)} account ending in ${single.value.accountNumber.slice(-4)}` : `Across ${selected.value.length} active accounts`
})
const summary = computed(() => {
  if (single.value) return `${cap(single.value.accountType)} •••• ${single.value.accountNumber.slice(-4)}`
  if (selected.value.length) return `${selected.value.length} active ${props.filter === "all" ? "accounts" : `${props.filter} accounts`}`
  return `No active ${props.filter === "all" ? "" : `${props.filter} `}account`
})
const filters = [["all", "All accounts"], ["savings", "Savings"], ["checking", "Checking"]]
</script>

<template>
  <BaseCard class="balance-card">
    <div class="balance-top">
      <span>{{ label }}</span>
      <button type="button" :aria-label="prefs.balanceHidden ? 'Show balance' : 'Hide balance'" @click="prefs.toggleBalanceHidden()">
        <AppIcon :name="prefs.balanceHidden ? 'eyeOff' : 'eye'" />
      </button>
    </div>
    <h2><BalanceValue :value="balance" /></h2>
    <p>{{ caption }}</p>
    <div class="account-tabs" role="group" aria-label="Account filter">
      <button v-for="[value, text] in filters" :key="value" type="button" :class="{ active: filter === value }" :aria-pressed="filter === value" @click="emit('update:filter', value)">{{ text }}</button>
    </div>
    <div class="account-number">
      <span>{{ summary }}</span>
      <button v-if="single" type="button" aria-label="Copy account number" @click="copy(single.accountNumber, 'Account number copied')"><AppIcon name="copy" :size="16" /></button>
    </div>
  </BaseCard>
</template>
