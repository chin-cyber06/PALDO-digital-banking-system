<script setup>
import { computed, onMounted, ref } from "vue"
import { useAccountsStore } from "~/stores/accounts"
import { useGoalsStore } from "~/stores/goals"
import { useTransactionsStore } from "~/stores/transactions"
import { useUiStore } from "~/stores/ui"
import { goalsSummary } from "~/utils/goals.js"
import { formatMoney } from "~/utils/money.js"

const route = useRoute()
const router = useRouter()
const goals = useGoalsStore()
const accounts = useAccountsStore()
const transactions = useTransactionsStore()
const ui = useUiStore()

const formOpen = ref(false)
const editing = ref(null)
const detailId = ref(null)
const contributeId = ref(null)
const cancelId = ref(null)
const cancelling = ref(false)
const cancelError = ref("")
const celebrating = ref(null)

onMounted(async () => {
  const loads = [goals.fetchAll()]
  if (!accounts.items.length) loads.push(accounts.fetchAll())
  if (transactions.status === "idle") loads.push(transactions.fetchAll())
  await Promise.all(loads)
  // Arrived from the dashboard's "Add to Goal" quick action
  if (route.query.contribute) {
    router.replace({ query: {} })
    const first = goals.activeItems[0]
    if (first) contributeId.value = first.id
    else ui.notify("Create a savings goal first.")
  }
})

const summary = computed(() => goalsSummary(goals.items))
const firstLoad = computed(() => !goals.items.length && !["success", "error"].includes(goals.status))
const detailGoal = computed(() => goals.byId(detailId.value))
const contributeGoal = computed(() => goals.byId(contributeId.value))
const cancelGoal = computed(() => goals.byId(cancelId.value))
const cancelAccount = computed(() => accounts.byId(cancelGoal.value?.accountId))

function openForm(goal = null) {
  editing.value = goal
  formOpen.value = true
}
function onSaved({ editing: wasEditing }) {
  formOpen.value = false
  ui.notify(wasEditing ? "Goal updated" : "Goal created")
}
function onContributed({ goal, completed, amount }) {
  contributeId.value = null
  ui.notify(`${formatMoney(amount)} added to ${goal?.name ?? "your goal"}`)
  if (completed) celebrating.value = goal
}
function openCancel(id) {
  cancelError.value = ""
  cancelId.value = id
}
function closeCancel() {
  if (!cancelling.value) cancelId.value = null // can't dismiss while the request is running
}
async function confirmCancel() {
  if (cancelling.value || !cancelGoal.value) return // duplicate submission guard
  cancelling.value = true
  cancelError.value = ""
  try {
    const result = await goals.cancel(cancelId.value)
    if (!result) return
    cancelId.value = null
    ui.notify(result.refundedAmount > 0 ? `Goal cancelled. ${formatMoney(result.refundedAmount)} returned to your account.` : "Goal cancelled")
  } catch (error) {
    cancelError.value = error.message || "We couldn't cancel this goal. Please try again."
    ui.notifyError(cancelError.value)
  } finally {
    cancelling.value = false
  }
}
</script>

<template>
  <div class="page">
    <header class="page-heading">
      <div><p>SAVE &amp; GROW</p><h1>Savings goals</h1><span>Small steps today. Bigger moments tomorrow.</span></div>
      <BaseButton :disabled="!ui.online" @click="openForm()"><AppIcon name="plus" /> Create goal</BaseButton>
    </header>

    <div v-if="goals.error" class="error-banner" role="alert">× <span>We couldn’t load your goals. {{ goals.error }} <button type="button" class="inline-link" @click="goals.fetchAll()">Retry</button></span></div>
    <div v-else-if="firstLoad" aria-busy="true"><div class="skeleton" style="height: 120px" /><div class="skeleton" style="height: 220px" /></div>

    <template v-else>
      <BaseCard class="goals-summary">
        <div><small>TOTAL SAVED TOWARD GOALS</small><h2><BalanceValue :value="summary.totalSaved" /></h2><p><span>Computed from completed contributions</span></p></div>
        <div class="goal-ring" :style="{ background: `conic-gradient(#fff ${summary.percent}%, rgba(255,255,255,.22) ${summary.percent}%)` }" role="img" :aria-label="`Overall progress ${summary.percent} percent`"><span>{{ summary.percent }}%</span></div>
        <div><strong>{{ summary.active }}</strong><small>Active goals</small></div>
        <div><strong>{{ summary.completed }}</strong><small>Completed</small></div>
      </BaseCard>

      <div v-if="goals.items.length" class="goals-grid">
        <GoalCard v-for="goal in goals.items" :key="goal.id" :goal="goal">
          <template #actions>
            <BaseButton v-if="goal.status === 'completed'" variant="secondary" :arrow="false" @click="celebrating = goal">View celebration</BaseButton>
            <BaseButton v-else variant="secondary" :arrow="false" :disabled="goal.status === 'cancelled' || !ui.online" @click="contributeId = goal.id">{{ goal.status === "cancelled" ? "Goal cancelled" : "Add money" }}</BaseButton>
            <button type="button" class="text-btn" @click="detailId = goal.id">View details</button>
          </template>
        </GoalCard>
      </div>
      <BaseCard v-else class="empty" style="margin-top: 24px">
        <div>₱</div><h3>No savings goals yet</h3><p>Create your first goal and start building toward it.</p>
        <BaseButton :disabled="!ui.online" @click="openForm()">Create a goal</BaseButton>
      </BaseCard>

      <BaseCard class="tip-card">
        <span aria-hidden="true">↗</span>
        <div><small>PALDO MONEY TIP</small><h3>Automate your progress</h3><p>Even ₱50.00 a day becomes ₱18,250.00 in a year. Consistency beats intensity.</p></div>
      </BaseCard>
    </template>

    <GoalFormModal v-if="formOpen" :goal="editing" @close="formOpen = false" @saved="onSaved" />
    <GoalDetailModal v-if="detailGoal" :goal="detailGoal" @close="detailId = null" @edit="openForm(detailGoal); detailId = null" @contribute="contributeId = detailGoal.id; detailId = null" @cancel="openCancel(detailGoal.id); detailId = null" />
    <ContributeModal v-if="contributeGoal" :goal="contributeGoal" @close="contributeId = null" @done="onContributed" />
    <GoalCancelModal v-if="cancelGoal" :goal="cancelGoal" :account="cancelAccount" :loading="cancelling" :error="cancelError" :disabled="!ui.online" @close="closeCancel" @confirm="confirmCancel" />
    <GoalCelebration v-if="celebrating" :goal="celebrating" @close="celebrating = null" />
  </div>
</template>
