<script setup>
import { ref } from "vue"
import { useFocusTrap } from "~/composables/useFocusTrap.js"
import { useClipboard } from "~/composables/useClipboard.js"
import { useAccountsStore } from "~/stores/accounts"
import { accountLabel, formatDateTime, maskAccountNumber } from "~/utils/format.js"
import { formatMoney } from "~/utils/money.js"
import { TYPE_LABELS, txIcon } from "~/utils/transactions.js"

defineProps({ transaction: { type: Object, required: true } })
const emit = defineEmits(["close"])

const accounts = useAccountsStore()
const copy = useClipboard()
const panel = ref(null)
useFocusTrap(panel, { onEscape: () => emit("close") })

async function goToGoals() {
  emit("close")
  await navigateTo("/goals")
}
</script>

<template>
  <Teleport to="body">
    <div class="drawer-backdrop" @mousedown.self="emit('close')">
      <aside ref="panel" class="drawer" role="dialog" aria-modal="true" aria-label="Transaction details" tabindex="-1">
        <div class="modal-head">
          <h3>Transaction details</h3>
          <button type="button" class="icon-btn" aria-label="Close" @click="emit('close')"><AppIcon name="close" /></button>
        </div>

        <div class="detail-icon" :class="transaction.direction"><AppIcon :name="txIcon(transaction.type)" :size="28" /></div>
        <div class="drawer-summary">
          <h2>{{ transaction.description }}</h2>
          <h1 :class="transaction.direction">{{ transaction.direction === "credit" ? "+" : "−" }}{{ formatMoney(transaction.amount) }}</h1>
          <StatusBadge :status="transaction.status" />
        </div>

        <div class="review-list detail-list">
          <p><span>Reference no.</span><b>{{ transaction.reference }}</b></p>
          <p><span>Type</span><b>{{ TYPE_LABELS[transaction.type] ?? transaction.type }}</b></p>
          <p><span>Fee</span><b>{{ formatMoney(transaction.fee) }}</b></p>
          <p><span>Account</span><b>{{ accountLabel(accounts.byId(transaction.accountId)) }}</b></p>

          <template v-if="transaction.type === 'transfer' && transaction.detail">
            <p><span>Recipient</span><b>{{ transaction.detail.recipientName }}</b></p>
            <p><span>Recipient account</span><b>{{ maskAccountNumber(transaction.detail.recipientAccount) }}</b></p>
            <p><span>Bank</span><b>{{ transaction.detail.recipientBank }}<template v-if="transaction.detail.recipientAccountId"> · PALDO account</template></b></p>
            <p><span>Note</span><b>{{ transaction.detail.note || "—" }}</b></p>
          </template>
          <template v-if="transaction.type === 'bill_payment' && transaction.detail">
            <p><span>Biller</span><b>{{ transaction.detail.biller }}</b></p>
            <p><span>Bill category</span><b>{{ transaction.detail.billCategory }}</b></p>
            <p><span>Account reference</span><b>{{ transaction.detail.accountReference }}</b></p>
          </template>
          <p v-if="transaction.type === 'goal_contribution' && transaction.detail">
            <span>Goal</span>
            <button type="button" class="text-btn" @click="goToGoals">{{ transaction.detail.goalName }} →</button>
          </p>

          <p><span>Created</span><b>{{ formatDateTime(transaction.createdAt) }}</b></p>
          <p><span>Updated</span><b>{{ formatDateTime(transaction.updatedAt) }}</b></p>
          <p><span>Balance after</span><b><BalanceValue :value="transaction.balanceAfter" /></b></p>
        </div>

        <BaseButton variant="secondary" class="full" @click="copy(transaction.reference, 'Reference copied')">
          <AppIcon name="copy" /> Copy reference
        </BaseButton>
      </aside>
    </div>
  </Teleport>
</template>
