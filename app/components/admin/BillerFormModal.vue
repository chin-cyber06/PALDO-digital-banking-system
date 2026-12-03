<script setup>
import { computed, reactive, ref } from "vue"
import { BILLER_STATUSES } from "~~/shared/constants.js"
import { validateBiller } from "~/schemas/admin.js"
import { useAdminStore } from "~/stores/admin"
import { isValidPattern } from "~/utils/admin.js"
import { referenceMatches } from "~/utils/bills.js"
import { centavosToInput, sanitizeAmountInput } from "~/utils/money.js"

const props = defineProps({ biller: { type: Object, default: null } }) // null = add
const emit = defineEmits(["close", "saved"])
const admin = useAdminStore()

const form = reactive({
  categoryId: props.biller?.categoryId ?? admin.categories[0]?.id ?? "",
  name: props.biller?.name ?? "",
  referenceLabel: props.biller?.referenceLabel ?? "",
  referencePattern: props.biller?.referencePattern ?? "^\\d{8,16}$",
  minAmount: props.biller ? centavosToInput(props.biller.minAmount) : "0",
  maxAmount: props.biller ? centavosToInput(props.biller.maxAmount) : "10000",
  status: props.biller?.status ?? "active",
})
const errors = ref({})
const banner = ref("")
const saving = ref(false)
const sample = ref("")

// Live check so admins can try a reference against the pattern before saving.
const sampleResult = computed(() => (sample.value && isValidPattern(form.referencePattern) ? referenceMatches(form, sample.value) : null))

async function save() {
  banner.value = ""
  const checked = validateBiller(form)
  errors.value = checked.errors
  if (!checked.success) return
  saving.value = true
  try {
    const saved = await admin.saveBiller(props.biller?.id ?? null, checked.data)
    emit("saved", { saved, editing: Boolean(props.biller) })
  } catch (error) {
    errors.value = error.fields ?? {}
    banner.value = error.fields ? "" : error.message
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <BaseModal :title="biller ? 'Edit biller' : 'Add biller'" @close="emit('close')">
    <form novalidate @submit.prevent="save">
      <div v-if="banner" class="error-banner" role="alert">× <span>{{ banner }}</span></div>
      <label class="field">
        <span>Category</span>
        <select v-model="form.categoryId"><option v-for="c in admin.categories" :key="c.id" :value="c.id">{{ c.icon }} {{ c.name }}</option></select>
        <small v-if="errors.categoryId" role="alert">{{ errors.categoryId }}</small>
      </label>
      <BaseField v-model="form.name" label="Name" autocomplete="off" :error="errors.name" />
      <BaseField v-model="form.referenceLabel" label="Reference label" placeholder="e.g. 10-digit account number" autocomplete="off" :error="errors.referenceLabel" />
      <BaseField v-model="form.referencePattern" label="Reference pattern" placeholder="^\d{10}$" autocomplete="off" :error="errors.referencePattern" />
      <label class="pattern-test">
        <span>Try a reference:</span>
        <input v-model="sample" placeholder="e.g. 8234500123" aria-label="Test a reference against the pattern" />
        <b v-if="sampleResult === true" class="ok">✓ matches</b>
        <b v-else-if="sampleResult === false" class="no">× no match</b>
      </label>
      <div class="form-row">
        <BaseField :model-value="form.minAmount" label="Minimum amount" inputmode="decimal" :error="errors.minAmount" @update:model-value="form.minAmount = sanitizeAmountInput($event)" />
        <BaseField :model-value="form.maxAmount" label="Maximum amount" inputmode="decimal" :error="errors.maxAmount" @update:model-value="form.maxAmount = sanitizeAmountInput($event)" />
      </div>
      <label class="field">
        <span>Status</span>
        <select v-model="form.status"><option v-for="s in BILLER_STATUSES" :key="s" :value="s" style="text-transform: capitalize">{{ s }}</option></select>
      </label>
      <BaseButton type="submit" class="full" :loading="saving">Save biller</BaseButton>
    </form>
  </BaseModal>
</template>
