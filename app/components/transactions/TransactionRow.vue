<script setup>
import { formatMoney } from "~/utils/money.js"
import { txIcon } from "~/utils/transactions.js"

defineProps({ transaction: { type: Object, required: true } })
const emit = defineEmits(["open"])

const date = (iso) => new Date(iso).toLocaleDateString("en-PH", { month: "short", day: "numeric" })
const time = (iso) => new Date(iso).toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" })
</script>

<template>
  <button type="button" class="transaction-row" @click="emit('open', transaction)">
    <span class="tx-icon" :class="transaction.direction"><AppIcon :name="txIcon(transaction.type)" /></span>
    <span class="tx-main">
      <strong>{{ transaction.description }}</strong>
      <small>{{ date(transaction.createdAt) }} · {{ time(transaction.createdAt) }} · {{ transaction.reference }}</small>
    </span>
    <StatusBadge :status="transaction.status" />
    <strong class="amount" :class="transaction.direction">
      {{ transaction.direction === "credit" ? "+" : "−" }}{{ formatMoney(transaction.amount) }}
    </strong>
  </button>
</template>
