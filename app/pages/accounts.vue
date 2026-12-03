<script setup>
import { computed, onMounted, ref, watch } from "vue"
import { useAccountsStore } from "~/stores/accounts"
import { useGoalsStore } from "~/stores/goals"
import { useTransactionsStore } from "~/stores/transactions"
import { useUiStore } from "~/stores/ui"

const accounts = useAccountsStore()
const transactions = useTransactionsStore()
const goals = useGoalsStore()
const ui = useUiStore()

const selectedId = ref("")
const sheetOpen = ref(false)
const opening = ref(false)

const load = () => Promise.all([accounts.fetchAll(), transactions.fetchAll(), goals.fetchAll()])
onMounted(load)
watch(() => accounts.items, (items) => {
  if (!items.some((a) => a.id === selectedId.value)) selectedId.value = items[0]?.id ?? ""
}, { immediate: true })

const selected = computed(() => accounts.byId(selectedId.value))
const firstLoad = computed(() => !accounts.items.length && !["success", "error"].includes(accounts.status))

async function openAccount(type) {
  opening.value = true
  try {
    const account = await accounts.open(type)
    selectedId.value = account.id
    sheetOpen.value = false
    ui.notify(`${type === "savings" ? "Savings" : "Checking"} account opened`)
  } catch (error) {
    ui.notifyError(error.message)
  } finally {
    opening.value = false
  }
}
</script>

<template>
  <div class="page">
    <header class="page-heading">
      <div>
        <p>YOUR ACCOUNTS</p>
        <h1>Accounts</h1>
        <span>Review balances, activity, and account information.</span>
      </div>
      <BaseButton :disabled="!ui.online" @click="sheetOpen = true"><AppIcon name="plus" /> Open new account</BaseButton>
    </header>

    <div v-if="accounts.error" class="error-banner" role="alert">
      × <span>We couldn’t load your accounts. {{ accounts.error }} <button type="button" class="inline-link" @click="load">Retry</button></span>
    </div>
    <div v-else-if="firstLoad" aria-busy="true"><div v-for="n in 3" :key="n" class="skeleton" style="height: 96px" /></div>

    <template v-else>
      <div v-if="accounts.isEmpty" class="empty"><div>₱</div><h3>No accounts yet</h3><p>Open your first account to get started.</p></div>
      <div class="account-grid">
        <AccountCard v-for="(account, index) in accounts.items" :key="account.id" :account="account" :primary="index === 0" :selected="account.id === selectedId" @click="selectedId = account.id" />
      </div>
      <AccountDetail v-if="selected" :key="selected.id" :account="selected" />
    </template>

    <OpenAccountSheet v-if="sheetOpen" :busy="opening" @close="sheetOpen = false" @choose="openAccount" />
  </div>
</template>
