<script setup>
import { computed } from "vue"
import { useTransactionsStore } from "~/stores/transactions"
import { useUiStore } from "~/stores/ui"
import { formatDate } from "~/utils/format.js"
import { goalProgress } from "~/utils/goals.js"
import { formatMoney } from "~/utils/money.js"

const props = defineProps({ goal: { type: Object, required: true } })
const emit = defineEmits(["close", "edit", "contribute", "cancel"])
const transactions = useTransactionsStore()
const ui = useUiStore()

const progress = computed(() => goalProgress(props.goal))
const history = computed(() => transactions.items.filter((t) => t.type === "goal_contribution" && t.detail?.goalId === props.goal.id))
</script>

<template>
  <BaseModal :title="goal.name" @close="emit('close')">
    <div class="goal-detail-hero">
      <div class="detail-goal-ring" :style="{ background: `conic-gradient(var(--primary) ${progress.percent}%, var(--border) ${progress.percent}%)` }"><span>{{ progress.percent }}%</span></div>
      <div>
        <StatusBadge :status="goal.status" />
        <h3><BalanceValue :value="goal.savedAmount" /> of {{ formatMoney(goal.targetAmount) }}</h3>
        <p>{{ goal.status === "active" ? `${progress.daysLeft} days left · ` : "" }}Target {{ formatDate(goal.targetDate + "T00:00:00") }}</p>
      </div>
    </div>
    <div class="progress" role="progressbar" :aria-valuenow="progress.percent" aria-valuemin="0" aria-valuemax="100" :aria-label="`${goal.name} progress`"><i :style="{ width: `${progress.percent}%` }" /></div>

    <SectionTitle title="Contribution history" />
    <div class="goal-history">
      <div v-for="item in history" :key="item.id">
        <span><AppIcon name="plus" /></span>
        <div><strong>{{ formatMoney(item.amount) }}</strong><small>{{ formatDate(item.createdAt) }} · {{ item.reference }}</small></div>
        <StatusBadge v-if="item.status !== 'completed'" :status="item.status" />
      </div>
      <p v-if="!history.length" style="color: var(--muted); font-size: 12px">No contributions yet.</p>
    </div>

    <div class="goal-detail-actions">
      <BaseButton variant="secondary" :arrow="false" :disabled="!ui.online" @click="emit('edit')">Edit goal</BaseButton>
      <template v-if="goal.status === 'active'">
        <BaseButton :disabled="!ui.online" @click="emit('contribute')">Add money</BaseButton>
        <BaseButton variant="ghost" :disabled="!ui.online" @click="emit('cancel')">Cancel goal</BaseButton>
      </template>
    </div>
  </BaseModal>
</template>
