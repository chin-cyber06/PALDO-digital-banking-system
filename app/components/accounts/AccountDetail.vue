<script setup>
import { computed, ref } from "vue"
import { useClipboard } from "~/composables/useClipboard.js"
import { useGoalsStore } from "~/stores/goals"
import { useTransactionsStore } from "~/stores/transactions"
import { formatDateTime } from "~/utils/format.js"
import { formatMoney } from "~/utils/money.js"

const props = defineProps({ account: { type: Object, required: true } })
const transactions = useTransactionsStore()
const goals = useGoalsStore()
const copy = useClipboard()

const tab = ref("transactions")
const tabs = ["transactions", "goals", "details"]
const active = computed(() => props.account.status === "active")
const accountTransactions = computed(() => transactions.forAccount(props.account.id))
const linkedGoals = computed(() => goals.forAccount(props.account.id))
</script>

<template>
  <BaseCard class="account-detail-card">
    <div class="account-detail-head">
      <div>
        <small>{{ account.accountType.toUpperCase() }} ACCOUNT</small>
        <h2><BalanceValue :value="account.balance" /></h2>
        <span>{{ account.accountNumber }}</span>
      </div>
      <button type="button" class="icon-btn" aria-label="Copy account number" @click="copy(account.accountNumber, 'Account number copied')"><AppIcon name="copy" /></button>
    </div>

    <div v-if="!active" class="account-lock-state">
      <span><AppIcon name="settings" /></span>
      <div>
        <strong>This account is {{ account.status }}</strong>
        <p>{{ account.status === "frozen" ? "Money actions are disabled while PALDO reviews this account." : "This account is closed and can no longer be used for transactions." }}</p>
      </div>
    </div>

    <div class="account-detail-actions">
      <BaseButton :disabled="!active" @click="navigateTo(`/deposit?account=${account.id}`)">Deposit</BaseButton>
      <BaseButton variant="secondary" :disabled="!active" @click="navigateTo(`/withdraw?account=${account.id}`)">Withdraw</BaseButton>
      <BaseButton variant="secondary" :disabled="!active" @click="navigateTo(`/transfer?account=${account.id}`)">Transfer</BaseButton>
    </div>

    <div class="account-detail-tabs" role="tablist" aria-label="Account sections">
      <button v-for="item in tabs" :key="item" type="button" role="tab" :aria-selected="tab === item" :class="{ active: tab === item }" @click="tab = item">{{ item }}</button>
    </div>

    <div v-if="tab === 'transactions'" class="account-tab-list" role="tabpanel">
      <TransactionRow v-for="t in accountTransactions.slice(0, 6)" :key="t.id" :transaction="t" @open="transactions.openReceipt" />
      <div v-if="!accountTransactions.length" class="empty compact"><h3>No transactions yet</h3><p>Activity for this account will appear here.</p></div>
    </div>

    <div v-else-if="tab === 'goals'" class="linked-goals" role="tabpanel">
      <div v-for="goal in linkedGoals" :key="goal.id">
        <span><AppIcon name="goals" /></span>
        <div><strong>{{ goal.name }}</strong><small><BalanceValue :value="goal.savedAmount" /> of {{ formatMoney(goal.targetAmount) }}</small></div>
      </div>
      <div v-if="!linkedGoals.length" class="empty compact"><h3>No linked goals</h3><p>Goals linked to this account will appear here.</p></div>
    </div>

    <div v-else class="review-list" role="tabpanel">
      <p><span>Account number</span><b>{{ account.accountNumber }}</b></p>
      <p><span>Account type</span><b style="text-transform: capitalize">{{ account.accountType }}</b></p>
      <p><span>Currency</span><b>PHP</b></p>
      <p><span>Status</span><StatusBadge :status="account.status" /></p>
      <p><span>Updated</span><b>{{ formatDateTime(account.updatedAt) }}</b></p>
    </div>
  </BaseCard>
</template>
