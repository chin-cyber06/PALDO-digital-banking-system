<script setup>
import { computed, ref } from "vue"
import { formatMoney } from "~/utils/money.js"
import { spendingByCategory } from "~/utils/transactions.js"

const props = defineProps({ transactions: { type: Array, default: () => [] } })
const period = ref("7D")
const result = computed(() => spendingByCategory(props.transactions, period.value === "7D" ? 7 : 30))
const donutStyle = computed(() => ({
  "--transfer-end": result.value.stops[0],
  "--bills-end": result.value.stops[1],
  "--goals-end": result.value.stops[2],
  "--withdrawals-end": result.value.stops[3],
}))
const summary = computed(() => result.value.categories.map((c) => `${c.label} ${formatMoney(c.amount)}`).join(", "))
</script>

<template>
  <BaseCard class="spending-card">
    <div class="card-head">
      <div><small>SPENDING OVERVIEW</small><h3>Money flow</h3></div>
      <div class="mini-toggle" role="group" aria-label="Period">
        <button v-for="p in ['7D', '30D']" :key="p" type="button" :class="{ active: period === p }" :aria-pressed="period === p" @click="period = p">{{ p }}</button>
      </div>
    </div>
    <div class="chart-wrap">
      <div class="donut" :class="{ empty: result.total === 0 }" :style="donutStyle" role="img" :aria-label="`Spent in the last ${period}: ${formatMoney(result.total)}. ${summary}`">
        <div><small>Spent · {{ period }}</small><strong>{{ formatMoney(result.total) }}</strong></div>
      </div>
      <div class="legend">
        <p v-for="c in result.categories" :key="c.type"><i :class="`c-${c.key}`" />{{ c.label }} <strong>{{ formatMoney(c.amount) }}</strong></p>
      </div>
    </div>
  </BaseCard>
</template>
