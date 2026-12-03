<script setup>
import { computed } from "vue"
import { formatMoney } from "~/utils/money.js"
import { billsByCategory } from "~/utils/transactions.js"

const props = defineProps({ transactions: { type: Array, default: () => [] } })
const rows = computed(() => billsByCategory(props.transactions))
const max = computed(() => Math.max(...rows.value.map((r) => r.total), 1))
</script>

<template>
  <BaseCard class="bills-breakdown">
    <div class="card-head"><div><small>BILLS BREAKDOWN</small><h3>By bill category</h3></div></div>
    <div class="bill-bars">
      <div v-for="row in rows" :key="row.name">
        <span>{{ row.name }}</span>
        <i><b :style="{ width: `${row.total ? Math.max(4, (row.total / max) * 100) : 0}%` }" /></i>
        <strong>{{ formatMoney(row.total) }}</strong>
      </div>
    </div>
  </BaseCard>
</template>
