<script setup>
import { computed, reactive, ref, watch } from "vue"
import { FIELD_LIMITS, SAME_BANK } from "~~/shared/constants.js"
import { externalRecipientSchema } from "~/schemas/movements.js"
import { useAccountsStore } from "~/stores/accounts"
import { useBeneficiariesStore } from "~/stores/beneficiaries"
import { validate } from "~/utils/validation.js"

const props = defineProps({
  modelValue: { type: Object, default: null }, // { name, bank, accountNumber, accountId?, saved?, nickname? }
  saveBeneficiary: { type: Boolean, default: false },
})
const emit = defineEmits(["update:modelValue", "update:saveBeneficiary"])

const beneficiaries = useBeneficiariesStore()
const accounts = useAccountsStore()

const modes = [["saved", "Saved beneficiary"], ["paldo", "Another PALDO account"], ["bank", "Other bank"]]
const mode = ref("saved")
const search = ref("")
const errorText = ref("")
const paldo = reactive({ number: "", status: "idle", message: "" }) // idle | loading | found | error
const external = reactive({ name: "", account: "", bank: "" })
const externalErrors = ref({})
let lookupSeq = 0

const initials = (name) => name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase()
const visible = computed(() => beneficiaries.items.filter((b) => `${b.name} ${b.nickname} ${b.bankName}`.toLowerCase().includes(search.value.trim().toLowerCase())))
const isSelected = (b) => props.modelValue?.bank === b.bankName && props.modelValue?.accountNumber === b.accountNumber

function setMode(next) {
  mode.value = next
  errorText.value = ""
  externalErrors.value = {}
  lookupSeq++
  paldo.number = ""
  paldo.status = "idle"
  emit("update:modelValue", null)
}

function pick(b) {
  errorText.value = ""
  emit("update:modelValue", { name: b.name, nickname: b.nickname, bank: b.bankName, accountNumber: b.accountNumber, accountId: b.accountId, saved: true })
}

// Look the account up as soon as 16 digits are typed; ignore answers that arrive late.
watch(() => paldo.number, async (number) => {
  const seq = ++lookupSeq
  paldo.status = "idle"
  paldo.message = ""
  errorText.value = ""
  if (mode.value !== "paldo") return
  emit("update:modelValue", null)
  if (number.length !== FIELD_LIMITS.accountNumber) return
  paldo.status = "loading"
  try {
    const found = await accounts.lookup(number)
    if (seq !== lookupSeq) return
    paldo.status = "found"
    emit("update:modelValue", { name: found.holderName, bank: SAME_BANK, accountNumber: number, accountId: found.accountId })
  } catch (error) {
    if (seq !== lookupSeq) return
    paldo.status = "error"
    paldo.message = error.message
  }
})

/** Called by the parent on Continue. Returns true when a valid recipient is selected. */
function validateStep() {
  errorText.value = ""
  if (mode.value === "saved") {
    if (!props.modelValue) { errorText.value = "Choose a saved beneficiary."; return false }
    return true
  }
  if (mode.value === "paldo") {
    if (paldo.number.length !== FIELD_LIMITS.accountNumber) { errorText.value = `Enter a valid ${FIELD_LIMITS.accountNumber}-digit PALDO account number.`; return false }
    if (paldo.status === "loading") { errorText.value = "Hold on, we’re checking that account."; return false }
    if (paldo.status !== "found") { errorText.value = paldo.message || "We couldn’t find that PALDO account."; return false }
    return true
  }
  const checked = validate(externalRecipientSchema, external)
  externalErrors.value = checked.errors
  if (checked.success && checked.data.bank.toLowerCase() === SAME_BANK.toLowerCase()) {
    externalErrors.value = { bank: "Use “Another PALDO account” to send to a PALDO account." }
    return false
  }
  if (!checked.success) return false
  emit("update:modelValue", { name: checked.data.name, bank: checked.data.bank, accountNumber: checked.data.account })
  return true
}
defineExpose({ validate: validateStep })
</script>

<template>
  <div>
    <SectionTitle title="Who are you sending to?" />
    <div class="recipient-tabs" role="tablist" aria-label="Recipient type">
      <button v-for="[value, text] in modes" :key="value" type="button" role="tab" :aria-selected="mode === value" :class="{ active: mode === value }" @click="setMode(value)">{{ text }}</button>
    </div>
    <div v-if="errorText" class="error-banner" role="alert">× <span>{{ errorText }}</span></div>

    <template v-if="mode === 'saved'">
      <label class="search-box"><AppIcon name="search" /><input v-model="search" type="search" placeholder="Search beneficiaries" aria-label="Search beneficiaries" /></label>
      <div v-if="beneficiaries.isLoading && !beneficiaries.items.length" aria-busy="true" style="margin-top: 17px"><div v-for="n in 3" :key="n" class="skeleton" /></div>
      <div v-else-if="visible.length" class="beneficiary-grid">
        <button v-for="b in visible" :key="b.id" type="button" class="beneficiary" :class="{ selected: isSelected(b) }" :aria-pressed="isSelected(b)" @click="pick(b)">
          <span>{{ initials(b.name) }}</span>
          <div><strong>{{ b.name }}</strong><small>{{ b.nickname }} · {{ b.bankName }}</small></div>
          <i>{{ isSelected(b) ? "✓" : "›" }}</i>
        </button>
      </div>
      <div v-else class="empty compact">
        <h3>{{ beneficiaries.items.length ? "No matches" : "No saved beneficiaries yet" }}</h3>
        <p>{{ beneficiaries.items.length ? "Try a different name or bank." : "Send to another PALDO account or another bank, or add one in Beneficiaries." }}</p>
      </div>
    </template>

    <template v-else-if="mode === 'paldo'">
      <BaseField :model-value="paldo.number" :label="`${FIELD_LIMITS.accountNumber}-digit PALDO account number`" placeholder="Enter account number" inputmode="numeric" :max-length="FIELD_LIMITS.accountNumber" @update:model-value="paldo.number = $event.replace(/\D/g, '')" />
      <div v-if="paldo.status === 'loading'" class="lookup-result loading" role="status"><span class="spinner" style="border-color: var(--border); border-top-color: var(--primary)" /> Checking account…</div>
      <div v-else-if="paldo.status === 'found' && modelValue" class="lookup-result" role="status">
        <AppIcon name="check" /><div><strong>{{ modelValue.name }}</strong><small>Internal transfer · instant · ₱0.00 fee</small></div>
      </div>
      <div v-else-if="paldo.status === 'error'" class="lookup-result error" role="alert"><AppIcon name="close" /><div><strong>{{ paldo.message }}</strong></div></div>
    </template>

    <template v-else>
      <BaseField v-model="external.name" label="Recipient name" autocomplete="off" :error="externalErrors.name" />
      <div class="form-row">
        <BaseField :model-value="external.account" label="Account number" inputmode="numeric" :max-length="16" :error="externalErrors.account" @update:model-value="external.account = $event.replace(/\D/g, '')" />
        <BaseField v-model="external.bank" label="Bank name" autocomplete="off" :error="externalErrors.bank" />
      </div>
      <label class="save-beneficiary"><input type="checkbox" :checked="saveBeneficiary" @change="emit('update:saveBeneficiary', $event.target.checked)" /><span>Save as beneficiary</span></label>
    </template>
  </div>
</template>
