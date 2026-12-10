<script setup>
import { computed, onMounted, ref } from "vue"
import { useAccountsStore } from "~/stores/accounts"
import { useGoalsStore } from "~/stores/goals"
import { useSessionStore } from "~/stores/session"
import { useTransactionsStore } from "~/stores/transactions"
import { useUiStore } from "~/stores/ui"
import { useT } from "~/composables/useT.js"
import { greetingKey } from "~/utils/format.js"

// Admin accounts have no customer data: send them to the Admin Dashboard instead of
// calling the customer accounts/transactions/goals endpoints (which fail for admins).
definePageMeta({
  middleware: [() => (useSessionStore().isAdmin ? navigateTo("/admin") : undefined)],
})

const session = useSessionStore()
const accounts = useAccountsStore()
const transactions = useTransactionsStore()
const goals = useGoalsStore()
const ui = useUiStore()
const t = useT()
const accountFilter = ref("all")

const load = () => (session.isAdmin ? Promise.resolve() : Promise.all([accounts.fetchAll(), transactions.fetchAll(), goals.fetchAll()]))
onMounted(load)

const today = new Date().toLocaleDateString("en-PH", { weekday: "long", month: "long", day: "numeric" })
const settled = (status) => status === "success" || status === "error"
const firstLoad = computed(() => !accounts.items.length && !(settled(accounts.status) && settled(transactions.status)))
const loadError = computed(() => accounts.error || transactions.error)
const visibleAccounts = computed(() => accounts.items.filter((a) => accountFilter.value === "all" || a.accountType === accountFilter.value))
const isNewCustomer = computed(() => accounts.status === "success" && transactions.status === "success" && !transactions.items.length && accounts.totalAvailable === 0)
</script>

<template>
  <div class="page">
    <header class="page-heading">
      <div>
        <p>{{ today }}</p>
        <h1>{{ t(greetingKey()) }}, {{ session.firstName }}</h1>
        <span>{{ t("dashboard.subtitle") }}</span>
      </div>
      <div class="role-pill"><span>{{ session.isAdmin ? "ADMIN" : "CUSTOMER" }}</span> Personal banking</div>
    </header>

    <div v-if="loadError" class="error-banner" role="alert">
      × <span>We couldn’t load your dashboard. {{ loadError }} <button type="button" class="inline-link" @click="load">Retry</button></span>
    </div>

    <div v-if="firstLoad" class="dashboard-grid" aria-busy="true" aria-label="Loading dashboard">
      <div class="skeleton" style="height: 270px; grid-column: span 5" />
      <div class="skeleton" style="height: 270px; grid-column: span 7" />
    </div>

    <template v-else>
      <div class="dashboard-grid">
        <BalanceCard v-model:filter="accountFilter" />
        <SpendingCard :transactions="transactions.items" />
        <QuickActions />
        <BillsBreakdown :transactions="transactions.items" />
      </div>

      <BaseCard v-if="isNewCustomer" class="first-deposit-empty">
        <span aria-hidden="true">₱</span>
        <div>
          <small>YOUR PALDO JOURNEY STARTS HERE</small>
          <h2>Make your first deposit</h2>
          <p>Add money to your savings account to start transferring, paying bills, and building goals.</p>
        </div>
        <BaseButton :disabled="!ui.online" @click="navigateTo('/deposit')">Make a deposit</BaseButton>
      </BaseCard>

      <div v-if="transactions.items.length" class="content-grid">
        <section>
          <SectionTitle title="Recent transactions">
            <template #action><NuxtLink to="/history" class="text-btn">View all <AppIcon name="arrow" :size="16" /></NuxtLink></template>
          </SectionTitle>
          <BaseCard class="transactions">
            <TransactionRow v-for="t in transactions.items.slice(0, 5)" :key="t.id" :transaction="t" @open="transactions.openReceipt" />
          </BaseCard>
        </section>
        <section>
          <SectionTitle title="Savings goals">
            <template #action><NuxtLink to="/goals" class="text-btn">View goals</NuxtLink></template>
          </SectionTitle>
          <div v-if="goals.activeItems.length" class="goal-preview">
            <GoalCard v-for="goal in goals.activeItems.slice(0, 2)" :key="goal.id" :goal="goal" clickable @click="navigateTo('/goals')" />
          </div>
          <BaseCard v-else class="empty compact"><h3>No active goals</h3><p>Create a savings goal to start building.</p></BaseCard>
        </section>
      </div>

      <SectionTitle title="Your accounts" />
      <div class="account-grid">
        <AccountCard v-for="(account, index) in visibleAccounts" :key="account.id" :account="account" :primary="index === 0" @click="navigateTo('/accounts')" />
      </div>
    </template>
  </div>
</template>
