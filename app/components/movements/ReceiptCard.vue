<script setup>
import { computed, ref } from "vue"
import { TAGLINE } from "~~/config/app.js"
import { useAccountsStore } from "~/stores/accounts"
import { useUiStore } from "~/stores/ui"
import { accountLabel } from "~/utils/format.js"
import { formatMoney } from "~/utils/money.js"
import { downloadReceipt, receiptFromTransaction, shareReceipt } from "~/utils/receipt.js"

const props = defineProps({
  transaction: { type: Object, required: true },
  canRetry: { type: Boolean, default: false }, // show "Retry" when the transaction failed
})
const emit = defineEmits(["retry", "repeat", "done"])

const accounts = useAccountsStore()
const ui = useUiStore()
const simulated = useDemoMode()
const busy = ref("")

const receipt = computed(() => receiptFromTransaction(props.transaction, { accountText: accountLabel(accounts.byId(props.transaction.accountId)) }))
const subtitle = computed(() => {
  if (!receipt.value.success) return "No money was deducted from your account."
  return { transfer: "Your money is on its way.", deposit: "The funds were added to your account.", withdrawal: "Your withdrawal is complete." }[props.transaction.type] ?? "Everything went through."
})

async function share() {
  busy.value = "share"
  try {
    const outcome = await shareReceipt(receipt.value, { simulated })
    if (outcome === "shared") ui.notify("Receipt shared")
    if (outcome === "copied") ui.notify("Receipt details copied")
  } catch {
    ui.notifyError("Couldn’t share the receipt.")
  } finally {
    busy.value = ""
  }
}
async function download() {
  busy.value = "download"
  try {
    await downloadReceipt(receipt.value, { simulated })
    ui.notify("Receipt downloaded")
  } catch {
    ui.notifyError("Couldn’t create the receipt image.")
  } finally {
    busy.value = ""
  }
}
</script>

<template>
  <div class="page result-page">
    <BaseCard class="result-card">
      <div class="result-icon" :class="receipt.success ? 'success' : 'fail'"><AppIcon :name="receipt.success ? 'check' : 'close'" :size="42" /></div>
      <p>{{ receipt.success ? "ALL DONE" : "WE COULDN’T COMPLETE THAT" }}</p>
      <h1>{{ receipt.title }}</h1>
      <span>{{ subtitle }}</span>
      <h2>{{ formatMoney(transaction.amount) }}</h2>

      <div class="receipt">
        <p v-for="[label, value] in receipt.lines" :key="label">
          <span>{{ label }}</span>
          <StatusBadge v-if="label === 'Status'" :status="transaction.status" />
          <b v-else>{{ value }}</b>
        </p>
        <p v-if="receipt.success"><span>Balance after</span><b><BalanceValue :value="transaction.balanceAfter" /></b></p>
      </div>

      <div class="receipt-tools">
        <BaseButton variant="secondary" :loading="busy === 'share'" :arrow="false" @click="share"><AppIcon name="arrow" /> Share</BaseButton>
        <BaseButton variant="secondary" :loading="busy === 'download'" :arrow="false" @click="download"><AppIcon name="copy" /> Download</BaseButton>
        <BaseButton v-if="receipt.success" variant="secondary" :arrow="false" @click="emit('repeat')"><AppIcon name="transfer" /> Repeat</BaseButton>
      </div>

      <div class="receipt-brand"><PaldoLogo /><small>{{ TAGLINE }}</small></div>
      <div class="result-actions">
        <BaseButton v-if="!receipt.success && canRetry" variant="secondary" :arrow="false" @click="emit('retry')">Retry</BaseButton>
        <BaseButton @click="emit('done')">Back to dashboard</BaseButton>
      </div>
    </BaseCard>
  </div>
</template>
