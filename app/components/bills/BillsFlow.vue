<script setup>
// Pay a bill: Category -> Biller -> Details -> Review (+ confirm) -> Receipt.
import { computed, onMounted, ref } from "vue"
import { useAccountsStore } from "~/stores/accounts"
import { useBillsStore } from "~/stores/bills"
import { useTransactionsStore } from "~/stores/transactions"
import { useUiStore } from "~/stores/ui"
import { validateBillDetails } from "~/utils/bills.js"
import { accountLabel } from "~/utils/format.js"
import { formatMoney, sanitizeAmountInput } from "~/utils/money.js"

const route = useRoute()
const bills = useBillsStore()
const accounts = useAccountsStore()
const transactions = useTransactionsStore()
const ui = useUiStore()

const newKey = () => globalThis.crypto?.randomUUID?.() ?? `idem-${Date.now()}-${Math.random().toString(36).slice(2)}`
let idempotencyKey = newKey()

const steps = ["Category", "Biller", "Details", "Review", "Done"]
const step = ref(0)
const categoryId = ref("")
const billerId = ref("")
const reference = ref("")
const amountText = ref("")
const sourceId = ref("")
const errors = ref({})
const banner = ref("")
const confirmOpen = ref(false)
const submitting = ref(false)
const result = ref(null)

const category = computed(() => bills.categoryOf(categoryId.value))
const biller = computed(() => bills.byId(billerId.value))
const source = computed(() => accounts.byId(sourceId.value))
const details = computed(() => (biller.value ? validateBillDetails({ biller: biller.value, reference: reference.value, amountText: amountText.value }) : { cents: 0, reference: "" }))
const catalogLoading = computed(() => !bills.categories.length && !["success", "error"].includes(bills.status))
const recentPayments = computed(() => transactions.items.filter((t) => t.type === "bill_payment").slice(0, 4))
const activeBillers = (id) => bills.billersFor(id).filter((b) => b.status === "active")

onMounted(async () => {
  const loads = [bills.fetchAll()]
  if (!accounts.items.length) loads.push(accounts.fetchAll())
  if (transactions.status === "idle") loads.push(transactions.fetchAll())
  await Promise.all(loads)
  const wanted = String(route.query.account ?? "")
  sourceId.value = accounts.activeItems.find((a) => a.id === wanted)?.id ?? accounts.activeItems[0]?.id ?? ""
})

function chooseCategory(id) {
  if (categoryId.value !== id) billerId.value = ""
  categoryId.value = id
}

function next() {
  banner.value = ""
  if (step.value === 0) {
    if (!categoryId.value) { banner.value = "Choose a bill category."; return }
    step.value = 1
  } else if (step.value === 1) {
    if (!billerId.value) { banner.value = "Choose a biller."; return }
    step.value = 2
  } else if (step.value === 2) {
    if (!source.value || source.value.status !== "active") { banner.value = "Choose an active account to pay from."; return }
    const checked = validateBillDetails({ biller: biller.value, reference: reference.value, amountText: amountText.value, balance: source.value.balance })
    errors.value = checked.errors
    if (!checked.ok) return
    step.value = 3
  } else if (step.value === 3) {
    confirmOpen.value = true
  }
}

async function pay() {
  if (submitting.value) return // double-click guard
  if (!ui.online) { confirmOpen.value = false; banner.value = "You’re offline. Reconnect to continue."; return }
  submitting.value = true
  try {
    result.value = await bills.pay({ billerId: billerId.value, accountId: sourceId.value, accountReference: details.value.reference, amount: details.value.cents, idempotencyKey })
    confirmOpen.value = false
    step.value = 4
  } catch (error) {
    confirmOpen.value = false
    banner.value = error.message
    if (error.fields?.accountReference || error.fields?.amount) {
      errors.value = { reference: error.fields.accountReference, amount: error.fields.amount }
      step.value = 2
    } else if (error.code === "BILLER_UNAVAILABLE" || error.code === "BILLER_NOT_FOUND") {
      bills.fetchAll() // the catalogue changed: refresh it
      billerId.value = ""
      step.value = 1
    }
  } finally {
    submitting.value = false
  }
}

function repeat() {
  idempotencyKey = newKey() // a repeat is a NEW payment
  result.value = null
  step.value = 3
}
</script>

<template>
  <ReceiptCard v-if="step === 4 && result" :transaction="result" @repeat="repeat" @done="navigateTo('/')" />

  <div v-else class="page narrow">
    <header class="page-heading">
      <div><p>BILLS PAYMENT</p><h1>Pay your bills</h1><span>Quick payments, zero lines.</span></div>
    </header>
    <FlowStepper :steps="steps" :current="step" />

    <BaseCard class="flow-card">
      <div v-if="banner" class="error-banner" role="alert">× <span>{{ banner }}</span></div>
      <div v-if="bills.error" class="error-banner" role="alert">× <span>We couldn’t load billers. {{ bills.error }} <button type="button" class="inline-link" @click="bills.fetchAll()">Retry</button></span></div>
      <div v-else-if="catalogLoading" aria-busy="true"><div v-for="n in 3" :key="n" class="skeleton" /></div>

      <template v-else-if="step === 0">
        <SectionTitle title="Choose a category" />
        <div class="category-grid">
          <button v-for="c in bills.categories" :key="c.id" type="button" :class="{ selected: categoryId === c.id }" :aria-pressed="categoryId === c.id" :disabled="!activeBillers(c.id).length" @click="chooseCategory(c.id)">
            <span aria-hidden="true">{{ c.icon }}</span>
            <strong>{{ c.name }}</strong>
            <small>{{ activeBillers(c.id)[0]?.name ?? "No billers available" }}</small>
          </button>
        </div>
      </template>

      <template v-else-if="step === 1">
        <SectionTitle :title="`Select ${category?.name ?? ''} biller`" />
        <div class="biller-list">
          <button v-for="b in bills.billersFor(categoryId)" :key="b.id" type="button" :class="{ selected: billerId === b.id }" :disabled="b.status !== 'active'" :aria-pressed="billerId === b.id" @click="billerId = b.id">
            <span aria-hidden="true">{{ category?.icon }}</span>
            <div><strong>{{ b.name }}</strong><small>{{ formatMoney(b.minAmount) }}–{{ formatMoney(b.maxAmount) }}</small></div>
            <span v-if="b.status !== 'active'" class="unavailable-chip">Unavailable</span>
            <b v-else>›</b>
          </button>
        </div>
      </template>

      <template v-else-if="step === 2">
        <SectionTitle title="Enter payment details" />
        <div class="selected-biller">
          <span aria-hidden="true">{{ category?.icon }}</span>
          <div><small>BILLER</small><strong>{{ biller?.name }}</strong></div>
        </div>
        <BaseField v-model="reference" :label="biller?.referenceLabel ?? 'Account reference'" placeholder="Enter your account reference" autocomplete="off" :error="errors.reference" />
        <BaseField :model-value="amountText" :label="`Amount (${formatMoney(biller?.minAmount)}–${formatMoney(biller?.maxAmount)})`" placeholder="₱0.00" inputmode="decimal" :error="errors.amount" @update:model-value="amountText = sanitizeAmountInput($event)" />
        <label class="field">
          <span>Pay from</span>
          <select v-model="sourceId">
            <option v-for="a in accounts.items" :key="a.id" :value="a.id" :disabled="a.status !== 'active'">{{ accountLabel(a) }}{{ a.status !== "active" ? ` · ${a.status}` : "" }}</option>
          </select>
        </label>
        <div v-if="source" class="source-account"><span class="account-symbol"><AppIcon name="card" /></span><div><small>AVAILABLE BALANCE</small><strong>{{ accountLabel(source) }}</strong></div><b><BalanceValue :value="source.balance" /></b></div>
        <div v-if="accounts.items.some((a) => a.status !== 'active')" class="blocked-banner">Frozen or closed accounts are disabled and can’t fund this payment.</div>
      </template>

      <template v-else-if="step === 3">
        <SectionTitle title="Review payment" />
        <div class="review-hero bill">
          <span aria-hidden="true">{{ category?.icon }}</span>
          <p>Payment to</p>
          <h3>{{ biller?.name }}</h3>
          <h2>{{ formatMoney(details.cents) }}</h2>
        </div>
        <div class="review-list">
          <p><span>{{ biller?.referenceLabel }}</span><b>{{ details.reference }}</b></p>
          <p><span>Pay from</span><b>{{ accountLabel(source) }}</b></p>
          <p><span>Fee</span><b>Free</b></p>
        </div>
      </template>

      <div v-if="!catalogLoading && !bills.error" class="flow-actions">
        <BaseButton v-if="step > 0" variant="secondary" @click="step--">Back</BaseButton>
        <BaseButton :disabled="!ui.online || (step === 2 && (!source || source.status !== 'active'))" @click="next">{{ step === 3 ? "Confirm & pay" : "Continue" }}</BaseButton>
      </div>
    </BaseCard>

    <div v-if="step === 0 && !catalogLoading" class="bills-insights">
      <BillsBreakdown :transactions="transactions.items" />
      <BaseCard class="recent-bills">
        <div class="card-head"><div><small>RECENT BILL PAYMENTS</small><h3>Latest payments</h3></div></div>
        <template v-if="recentPayments.length">
          <button v-for="p in recentPayments" :key="p.id" type="button" class="recent-bill-row" @click="transactions.openReceipt(p)">
            <span><AppIcon name="bills" /></span>
            <div><strong>{{ p.detail?.biller || p.description }}</strong><small>{{ p.detail?.billCategory }} · {{ p.reference }}</small></div>
            <b>{{ formatMoney(p.amount) }}</b>
          </button>
        </template>
        <p v-else class="insight-empty">No bill payments yet.</p>
      </BaseCard>
    </div>

    <BaseModal v-if="confirmOpen" title="Confirm bill payment?" @close="confirmOpen = false">
      <p>Pay {{ formatMoney(details.cents) }} to {{ biller?.name }} from {{ accountLabel(source) }}?</p>
      <div class="modal-actions">
        <BaseButton variant="secondary" @click="confirmOpen = false">Cancel</BaseButton>
        <BaseButton :loading="submitting" @click="pay">Confirm payment</BaseButton>
      </div>
    </BaseModal>
  </div>
</template>
