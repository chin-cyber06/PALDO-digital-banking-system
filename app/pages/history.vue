<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue"
import { useTransactionsStore } from "~/stores/transactions"
import { STATUS_FILTERS, TYPE_FILTERS, filterTransactions } from "~/utils/transactions.js"

const PAGE_SIZE = 15
const transactions = useTransactionsStore()

const type = ref("all")
const status = ref("all")
const search = ref("")
const visible = ref(PAGE_SIZE)
const changing = ref(false)
let timer

onMounted(() => transactions.fetchAll())
onBeforeUnmount(() => clearTimeout(timer))

const filtered = computed(() => filterTransactions(transactions.items, { type: type.value, status: status.value, search: search.value }))
const shown = computed(() => filtered.value.slice(0, visible.value))
const firstLoad = computed(() => !transactions.items.length && !["success", "error"].includes(transactions.status))
const hasFilters = computed(() => type.value !== "all" || status.value !== "all" || search.value.trim() !== "")

// Brief skeleton when switching filters keeps the list from "jumping".
watch([type, status], () => {
  visible.value = PAGE_SIZE
  changing.value = true
  clearTimeout(timer)
  timer = setTimeout(() => { changing.value = false }, 350)
})
watch(search, () => { visible.value = PAGE_SIZE })

function clearFilters() {
  type.value = "all"
  status.value = "all"
  search.value = ""
}
</script>

<template>
  <div class="page">
    <header class="page-heading">
      <div>
        <p>ACTIVITY</p>
        <h1>Transaction history</h1>
        <span>Every peso, all in one place.</span>
      </div>
    </header>

    <BaseCard class="filter-card">
      <label class="search-box">
        <AppIcon name="search" />
        <input v-model="search" type="search" placeholder="Search description or reference number" aria-label="Search transactions" />
      </label>
      <div class="filter-row">
        <button v-for="[value, label] in TYPE_FILTERS" :key="value" type="button" :class="{ active: type === value }" :aria-pressed="type === value" @click="type = value">{{ label }}</button>
        <select v-model="status" aria-label="Filter by status">
          <option value="all">All statuses</option>
          <option v-for="s in STATUS_FILTERS" :key="s" :value="s" style="text-transform: capitalize">{{ s }}</option>
        </select>
      </div>
    </BaseCard>

    <SectionTitle :title="`${filtered.length} ${filtered.length === 1 ? 'transaction' : 'transactions'}`">
      <template #action><button type="button" class="text-btn" :disabled="!hasFilters" @click="clearFilters">Clear filters</button></template>
    </SectionTitle>

    <div v-if="transactions.error" class="error-banner" role="alert">
      × <span>We couldn’t load your transactions. {{ transactions.error }} <button type="button" class="inline-link" @click="transactions.fetchAll()">Retry</button></span>
    </div>

    <BaseCard class="history-list">
      <div v-if="firstLoad || changing" aria-busy="true"><div v-for="n in 5" :key="n" class="skeleton" /></div>
      <template v-else-if="shown.length">
        <TransactionRow v-for="t in shown" :key="t.id" :transaction="t" @open="transactions.openReceipt" />
        <div v-if="filtered.length > shown.length" class="load-more">
          <BaseButton variant="secondary" @click="visible += PAGE_SIZE">Show more ({{ filtered.length - shown.length }} left)</BaseButton>
        </div>
      </template>
      <div v-else class="empty">
        <div>₱</div>
        <h3>{{ transactions.items.length ? "No transactions found" : "No transactions yet" }}</h3>
        <p>{{ transactions.items.length ? "Try changing or clearing your filters." : "Your activity will appear here once you make a deposit, transfer or payment." }}</p>
      </div>
    </BaseCard>
  </div>
</template>
