<script setup>
// Transfer: From -> Recipient -> Amount -> Review (+ OTP) -> Success receipt.
import { computed, onMounted, ref } from "vue"
import { FEES, OTP_LENGTH, SAME_BANK } from "~~/shared/constants.js"
import { otpSchema, transferAmountSchema } from "~/schemas/movements.js"
import { useAccountsStore } from "~/stores/accounts"
import { useBeneficiariesStore } from "~/stores/beneficiaries"
import { useSessionStore } from "~/stores/session"
import { useTransactionsStore } from "~/stores/transactions"
import { useUiStore } from "~/stores/ui"
import { accountLabel, maskAccountNumber } from "~/utils/format.js"
import { formatMoney, sanitizeAmountInput, toCentavos } from "~/utils/money.js"
import { validate } from "~/utils/validation.js"

const route = useRoute()
const accounts = useAccountsStore()
const beneficiaries = useBeneficiariesStore()
const transactions = useTransactionsStore()
const session = useSessionStore()
const ui = useUiStore()

const newKey = () => globalThis.crypto?.randomUUID?.() ?? `idem-${Date.now()}-${Math.random().toString(36).slice(2)}`
let idempotencyKey = newKey()

const steps = ["From", "Recipient", "Amount", "Review", "Success"]
const step = ref(0)
const sourceId = ref("")
const recipient = ref(null)
const saveBeneficiary = ref(false)
const amountText = ref("")
const note = ref("")
const errors = ref({})
const banner = ref("")
const otpOpen = ref(false)
const otp = ref("")
const otpError = ref("")
const submitting = ref(false)
const result = ref(null)
const recipientStep = ref(null)

const source = computed(() => accounts.byId(sourceId.value))
const cents = computed(() => toCentavos(amountText.value))
const internal = computed(() => recipient.value?.bank === SAME_BANK)
const fee = computed(() => (internal.value ? FEES.internalTransfer : FEES.externalTransfer))
const total = computed(() => (Number.isFinite(cents.value) ? cents.value : 0) + fee.value)
const overBalance = computed(() => Boolean(source.value) && total.value > source.value.balance)
const phoneTail = computed(() => (session.user?.phone ?? "").replace(/\D/g, "").slice(-4) || "••••")
const loadingAccounts = computed(() => !accounts.items.length && !["success", "error"].includes(accounts.status))
const initials = computed(() => (recipient.value?.name ?? "").split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase())

onMounted(async () => {
  const loads = [beneficiaries.fetchAll()]
  if (!accounts.items.length) loads.push(accounts.fetchAll())
  await Promise.all(loads)
  const wanted = String(route.query.account ?? "")
  sourceId.value = accounts.activeItems.find((a) => a.id === wanted)?.id ?? accounts.activeItems[0]?.id ?? accounts.items[0]?.id ?? ""
  // Arriving from Beneficiaries -> "Send money"
  const preset = beneficiaries.byId(String(route.query.to ?? ""))
  if (preset) recipient.value = { name: preset.name, nickname: preset.nickname, bank: preset.bankName, accountNumber: preset.accountNumber, accountId: preset.accountId, saved: true }
})

function next() {
  banner.value = ""
  errors.value = {}
  if (step.value === 0) {
    if (!source.value || source.value.status !== "active") { banner.value = "Choose an active account to send from."; return }
    step.value = 1
  } else if (step.value === 1) {
    if (!recipientStep.value?.validate()) return
    if (recipient.value.accountNumber === source.value.accountNumber) { banner.value = "You can’t transfer to the same account."; return }
    step.value = 2
  } else if (step.value === 2) {
    const checked = validate(transferAmountSchema, { amount: amountText.value, note: note.value || undefined })
    errors.value = checked.errors
    if (!checked.success) return
    if (overBalance.value) { errors.value = { amount: "Insufficient funds for the amount and fee." }; return }
    step.value = 3
  } else if (step.value === 3) {
    otp.value = ""
    otpError.value = ""
    otpOpen.value = true
  }
}

const addChip = (centavos) => {
  const current = Number.isFinite(cents.value) ? cents.value : 0
  amountText.value = ((current + centavos) / 100).toFixed(2).replace(/\.00$/, "")
}

async function confirm() {
  if (submitting.value) return // double-click guard
  const code = otpSchema.safeParse(otp.value)
  if (!code.success) { otpError.value = code.error.issues[0].message; return }
  if (!ui.online) { otpError.value = "You’re offline. Reconnect to continue."; return }
  submitting.value = true
  otpError.value = ""
  try {
    result.value = await transactions.transfer({
      sourceAccountId: sourceId.value,
      recipient: { name: recipient.value.name, bank: recipient.value.bank, accountNumber: recipient.value.accountNumber, accountId: recipient.value.accountId },
      amount: cents.value,
      note: note.value.trim(),
      otp: otp.value,
      idempotencyKey,
    })
    otpOpen.value = false
    step.value = 4
    if (result.value.status === "completed") saveRecipientIfAsked()
  } catch (error) {
    if (error.code === "INVALID_OTP") {
      otpError.value = error.fields?.otp ?? error.message
    } else {
      otpOpen.value = false
      banner.value = error.message
    }
  } finally {
    submitting.value = false
  }
}

async function saveRecipientIfAsked() {
  const r = recipient.value
  if (!saveBeneficiary.value || r.saved || beneficiaries.hasAccount(r.bank, r.accountNumber)) return
  try {
    await beneficiaries.add({ name: r.name, nickname: r.name.split(/\s+/)[0], bankName: r.bank, accountNumber: r.accountNumber })
    ui.notify(`${r.name} saved to your beneficiaries`)
  } catch {
    /* the transfer itself succeeded; saving is optional */
  }
}

function retry() { // a failed transfer is final: retrying is a NEW attempt
  idempotencyKey = newKey()
  result.value = null
  otp.value = ""
  step.value = 2
}
function repeat() {
  idempotencyKey = newKey()
  result.value = null
  otp.value = ""
  step.value = 3
}
</script>

<template>
  <ReceiptCard v-if="step === 4 && result" :transaction="result" can-retry @retry="retry" @repeat="repeat" @done="navigateTo('/')" />

  <div v-else class="page narrow">
    <header class="page-heading">
      <div><p>TRANSFER</p><h1>Send money</h1><span>Fast, secure transfers to anyone.</span></div>
    </header>
    <FlowStepper :steps="steps" :current="step" />

    <BaseCard class="flow-card">
      <div v-if="banner" class="error-banner" role="alert">× <span>{{ banner }}</span></div>
      <div v-if="loadingAccounts" aria-busy="true"><div v-for="n in 3" :key="n" class="skeleton" /></div>

      <template v-else-if="step === 0">
        <SectionTitle title="Choose a source account" />
        <div class="account-choice-list">
          <button v-for="a in accounts.items" :key="a.id" type="button" class="source-account" :class="{ selected: sourceId === a.id }" :disabled="a.status !== 'active'" :aria-pressed="sourceId === a.id" @click="sourceId = a.id">
            <span class="account-symbol">₱</span>
            <div><small>{{ a.accountType.toUpperCase() }}</small><strong>{{ maskAccountNumber(a.accountNumber) }}</strong></div>
            <b><BalanceValue :value="a.balance" /></b>
            <StatusBadge :status="a.status" />
          </button>
        </div>
        <div v-if="!accounts.activeItems.length" class="blocked-banner" style="margin-top: 14px">You have no active account to send from.</div>
      </template>

      <RecipientStep v-show="!loadingAccounts && step === 1" ref="recipientStep" v-model="recipient" v-model:save-beneficiary="saveBeneficiary" />

      <template v-if="!loadingAccounts && step === 2">
        <SectionTitle title="How much would you like to send?" />
        <div class="source-account">
          <span class="account-symbol">₱</span>
          <div><small>PAY FROM</small><strong>{{ accountLabel(source) }}</strong></div>
          <b><BalanceValue :value="source.balance" /></b>
        </div>
        <label class="amount-input">
          <span>AMOUNT</span>
          <div><b>₱</b><input :value="amountText" inputmode="decimal" placeholder="0.00" autofocus aria-label="Amount in pesos" @input="amountText = sanitizeAmountInput($event.target.value)" /></div>
        </label>
        <p v-if="errors.amount" class="field-error" role="alert">{{ errors.amount }}</p>
        <div class="chips"><button v-for="n in [50000, 100000, 500000]" :key="n" type="button" @click="addChip(n)">+ {{ formatMoney(n) }}</button></div>
        <p v-if="overBalance && !errors.amount" class="field-error">Amount plus fee exceeds your available balance.</p>
        <BaseField v-model="note" :label="`Note (optional) · ${note.length}/100`" placeholder="What’s this for?" :max-length="100" :error="errors.note" />
        <div class="fee-row"><span>Transfer fee</span><strong>{{ formatMoney(fee) }}</strong></div>
      </template>

      <template v-if="!loadingAccounts && step === 3">
        <SectionTitle title="Review your transfer" />
        <div class="review-hero">
          <span>{{ initials }}</span>
          <p>You’re sending</p>
          <h2>{{ formatMoney(cents) }}</h2>
          <strong>to {{ recipient.name }}</strong>
        </div>
        <div class="review-list">
          <p><span>From</span><b>{{ accountLabel(source) }}</b></p>
          <p><span>To</span><b>{{ recipient.bank }} • {{ recipient.accountNumber.slice(-4) }}</b></p>
          <p><span>Transfer fee</span><b>{{ formatMoney(fee) }}</b></p>
          <p><span>Note</span><b>{{ note || "—" }}</b></p>
          <p class="total"><span>Total debit</span><b>{{ formatMoney(total) }}</b></p>
        </div>
      </template>

      <div v-if="!loadingAccounts" class="flow-actions">
        <BaseButton v-if="step > 0" variant="secondary" @click="step--">Back</BaseButton>
        <BaseButton :disabled="!source || source.status !== 'active' || !ui.online" @click="next">{{ step === 3 ? "Confirm transfer" : "Continue" }}</BaseButton>
      </div>
    </BaseCard>

    <BaseModal v-if="otpOpen" title="Verify it’s you" @close="otpOpen = false">
      <form novalidate @submit.prevent="confirm">
        <p>Enter the {{ OTP_LENGTH }}-digit code sent to •••• {{ phoneTail }} to authorize this transfer.</p>
        <div class="otp-input">
          <BaseField :model-value="otp" label="One-time PIN" inputmode="numeric" autocomplete="one-time-code" :max-length="OTP_LENGTH" :error="otpError" @update:model-value="otp = $event.replace(/\D/g, '')" />
        </div>
        <BaseButton type="submit" class="full" :loading="submitting">Verify &amp; send</BaseButton>
      </form>
    </BaseModal>
  </div>
</template>
