<script setup>
import { computed } from "vue"
import { formatMoney } from "~/utils/money.js"

const props = defineProps({ goal: { type: Object, required: true }, clickable: { type: Boolean, default: false } })
const percent = computed(() => (props.goal.targetAmount ? Math.min(100, Math.round((props.goal.savedAmount / props.goal.targetAmount) * 100)) : 0))
</script>

<template>
  <BaseCard class="goal-card" :clickable="clickable">
    <div class="goal-top">
      <span class="goal-icon" :class="goal.iconColor"><AppIcon name="goals" /></span>
      <StatusBadge :status="goal.status" />
    </div>
    <h3>{{ goal.name }}</h3>
    <div class="progress-label">
      <span><BalanceValue :value="goal.savedAmount" /> saved</span>
      <strong>{{ percent }}%</strong>
    </div>
    <div class="progress" role="progressbar" :aria-valuenow="percent" aria-valuemin="0" aria-valuemax="100" :aria-label="`${goal.name} progress`"><i :style="{ width: `${percent}%` }" /></div>
    <small>Goal: {{ formatMoney(goal.targetAmount) }}</small>
    <div v-if="$slots.actions" class="goal-actions" @click.stop><slot name="actions" /></div>
  </BaseCard>
</template>
