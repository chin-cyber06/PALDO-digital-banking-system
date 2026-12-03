<script setup>
// Global receipt drawer. Open it from anywhere with useTransactionsStore().openReceipt(tx)
// or openById(id). Mounted once in the default layout; closes on navigation.
import { watch } from "vue"
import { useTransactionsStore } from "~/stores/transactions"

const transactions = useTransactionsStore()
const route = useRoute()
watch(() => route.fullPath, () => transactions.closeReceipt())
</script>

<template>
  <TransactionDrawerPanel v-if="transactions.selected" :transaction="transactions.selected" @close="transactions.closeReceipt()" />
</template>
