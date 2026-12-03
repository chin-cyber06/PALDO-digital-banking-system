<script setup>
// Deposit (kind="deposit") and Withdraw (kind="withdrawal"): Details -> Review -> Receipt.
import { computed, onMounted, reactive, ref } from "vue"
import { DEPOSIT_METHODS, FEES } from "~~/shared/constants.js"
import { validateDeposit, withdrawalSchema } from "~/schemas/movements.js"
import { useAccountsStore } from "~/stores/accounts"
import { useTransactionsStore } from "~/stores/transactions"
import { useUiStore } from "~/stores/ui"
import { accountLabel } from "~/utils/format.js"
import { formatMoney, sanitizeAmountInput, toCentavos } from "~/utils/money.js"
import { validate } from "~/utils/validation.js"

const props = defineProps({ kind: { type: String, required: true } }) // "deposit" | "withdrawal"
const isDeposit = computed(() => props.kind === "deposit")

const route = useRoute()
const accounts = useAccountsStore()
const transactions = useTransactionsStore()
const ui = useUiStore()

const newKey = () => globalThis.crypto?.randomUUID?.() ?? `idem-${Date.now()}-${Math.random().toString(36).slice(2)}`
let idempotencyKey = newKey()

const steps = ["Details", "Review", "Receipt"]
const step = ref(0) // 0 details, 1 review, 2 receipt
const form = reactive({ accountId: "", method: "", fundingDetail: "", amount: "", description: "" })
const errors = ref({})
const banner = ref("")
const password = ref("")
const passwordError = ref("")
const confirmOpen = ref(false)
const submitting = ref(false)
const result = ref(null)

const account = computed(() => accounts.byId(form.accountId))
const cents = computed(() => toCentavos(form.amount))
const fee = computed(() => (isDeposit.value ? 0 : FEES.withdrawal))
const balanceAfter = computed(() => (account.value ? account.value.balance + (isDeposit.value ? cents.value : -(cents.value + fee.value)) : 0))
const loadingAccounts = computed(() => !accounts.items.length && !["success", "error"].includes(accounts.status))

onMounted(async () => {
  if (!accounts.items.length) await accounts.fetchAll()
  const wanted = String(route.query.account ?? "")
  form.accountId = accounts.activeItems.find((a) => a.id === wanted)?.id ?? accounts.activeItems[0]?.id ?? accounts.items[0]?.id ?? ""
})

function review() {
  banner.value = ""
  if (!account.value || account.value.status !== "active") {
    banner.value = account.value ? `This account is ${account.value.status}. Money movement is blocked.` : "Choose an account first."
    return
  }
  const checked = isDeposit.value ? validateDeposit(form) : validate(withdrawalSchema, { amount: form.amount, description: form.description })
  errors.value = checked.errors
  if (!checked.success) return
  if (!isDeposit.value && cents.value + fee.value > account.value.balance) {
    errors.value = { amount: "Insufficient funds for this withdrawal." }
    return
  }
  step.value = 1
}

function openConfirm() {
  password.value = ""
  passwordError.value = ""
  banner.value = ""
  confirmOpen.value = true
}

async function confirm() {
  if (submitting.value) return // double-click guard
  if (!ui.online) { passwordError.value = "You’re offline. Reconnect to continue."; return }
  if (!password.value) { passwordError.value = "Enter your PALDO password to confirm."; return }
  submitting.value = true
  passwordError.value = ""
  try {
    const payload = { accountId: form.accountId, amount: cents.value, description: form.description.trim(), password: password.value, idempotencyKey }
    result.value = isDeposit.value
      ? await transactions.deposit({ ...payload, method: form.method, fundingDetail: form.fundingDetail.trim() })
      : await transactions.withdraw(payload)
    confirmOpen.value = false
    password.value = ""
    step.value = 2
  } catch (error) {
    if (error.code === "INVALID_PASSWORD") {
      passwordError.value = error.message
    } else {
      confirmOpen.value = false
      banner.value = error.message
      errors.value = error.fields ?? {}
      if (error.fields?.amount) step.value = 0
    }
  } finally {
    submitting.value = false
  }
}

function repeat() {
  idempotencyKey = newKey() // a repeat is a NEW transaction
  result.value = null
  step.value = 1
}
const label = computed(() => (isDeposit.value ? "deposit" : "withdrawal"))
</script>

<template>
  <ReceiptCard v-if="step === 2 && result" :transaction="result" @repeat="repeat" @done="navigateTo('/')" />

  <div v-else class="page narrow">
    <header class="page-heading">
      <div>
        <p>{{ isDeposit ? "ADD MONEY" : "CASH OUT" }}</p>
        <h1>{{ isDeposit ? "Deposit money" : "Withdraw money" }}</h1>
        <span>{{ isDeposit ? "Add funds to your PALDO account." : "Move funds out of your PALDO account." }}</span>
      </div>
    </header>
    <FlowStepper :steps="steps" :current="step" />

    <BaseCard class="flow-card">
      <div v-if="banner" class="error-banner" role="alert">× <span>{{ banner }}</span></div>

      <div v-if="loadingAccounts" aria-busy="true"><div v-for="n in 3" :key="n" class="skeleton" /></div>

      <template v-else-if="step === 0">
        <SectionTitle :title="`${isDeposit ? 'Deposit' : 'Withdrawal'} details`" />
        <label class="field">
          <span>{{ isDeposit ? "Destination account" : "Account" }}</span>
          <select v-model="form.accountId">
            <option v-for="a in accounts.items" :key="a.id" :value="a.id" :disabled="a.status !== 'active'">{{ accountLabel(a) }}{{ a.status !== "active" ? ` · ${a.status}` : "" }}</option>
          </select>
        </label>
        <div v-if="account" class="source-account">
          <span class="account-symbol">₱</span>
          <div><small>{{ isDeposit ? "DESTINATION BALANCE" : "AVAILABLE BALANCE" }}</small><strong><BalanceValue :value="account.balance" /></strong></div>
          <StatusBadge :status="account.status" />
        </div>
        <div v-if="account && account.status !== 'active'" class="blocked-banner">This account is {{ account.status }}. Deposits and withdrawals are unavailable.</div>

        <template v-if="isDeposit">
          <label class="field">
            <span>Deposit method</span>
            <select v-model="form.method" @change="form.fundingDetail = ''">
              <option value="">Select a deposit method</option>
              <option v-for="(text, value) in DEPOSIT_METHODS" :key="value" :value="value">{{ text }}</option>
            </select>
            <small v-if="errors.method" role="alert">{{ errors.method }}</small>
          </label>
          <BaseField v-if="form.method === 'bank'" v-model="form.fundingDetail" label="External funding bank" placeholder="e.g. BPI" :error="errors.fundingDetail" />
          <BaseField v-if="form.method === 'card'" :model-value="form.fundingDetail" label="Funding card last 4 digits" placeholder="0000" inputmode="numeric" :max-length="4" :error="errors.fundingDetail" @update:model-value="form.fundingDetail = $event.replace(/\D/g, '').slice(0, 4)" />
        </template>

        <BaseField :model-value="form.amount" label="Amount" placeholder="₱0.00" inputmode="decimal" :error="errors.amount" @update:model-value="form.amount = sanitizeAmountInput($event)" />
        <BaseField v-model="form.description" label="Description" :max-length="100" :placeholder="isDeposit ? 'e.g. Allowance deposit' : 'e.g. Cash withdrawal'" :error="errors.description" />
        <div v-if="!isDeposit" class="fee-row"><span>Withdrawal fee</span><strong>{{ formatMoney(fee) }}</strong></div>
      </template>

      <template v-else-if="step === 1">
        <SectionTitle :title="`Review ${label}`" />
        <div class="review-hero">
          <span>₱</span>
          <p>{{ isDeposit ? "You’re depositing" : "You’re withdrawing" }}</p>
          <h2>{{ formatMoney(cents) }}</h2>
          <strong>{{ accountLabel(account) }}</strong>
        </div>
        <div class="review-list">
          <template v-if="isDeposit">
            <p><span>Deposit method</span><b>{{ DEPOSIT_METHODS[form.method] }}</b></p>
            <p v-if="form.method === 'bank'"><span>Funding bank</span><b>{{ form.fundingDetail }}</b></p>
            <p v-if="form.method === 'card'"><span>Funding card</span><b>•••• {{ form.fundingDetail }}</b></p>
          </template>
          <p><span>{{ isDeposit ? "Destination account" : "Account" }}</span><b>{{ accountLabel(account) }}</b></p>
          <p><span>Amount</span><b>{{ formatMoney(cents) }}</b></p>
          <p><span>Description</span><b>{{ form.description }}</b></p>
          <p><span>Fee</span><b>{{ formatMoney(fee) }}</b></p>
          <p><span>Balance after</span><b><BalanceValue :value="balanceAfter" /></b></p>
        </div>
      </template>

      <div v-if="!loadingAccounts" class="flow-actions">
        <BaseButton v-if="step === 1" variant="secondary" @click="step = 0">Back</BaseButton>
        <BaseButton v-if="step === 0" :disabled="!account || account.status !== 'active'" @click="review">Review</BaseButton>
        <BaseButton v-else :disabled="!ui.online" @click="openConfirm">Confirm</BaseButton>
      </div>
    </BaseCard>

    <BaseModal v-if="confirmOpen" :title="`Confirm ${label}`" @close="confirmOpen = false">
      <form novalidate @submit.prevent="confirm">
        <p>Re-enter your password to authorize this transaction.</p>
        <BaseField v-model="password" label="Password" type="password" reveal autocomplete="current-password" :error="passwordError" />
        <BaseButton type="submit" class="full" :loading="submitting">Confirm transaction</BaseButton>
      </form>
    </BaseModal>
  </div>
</template>
