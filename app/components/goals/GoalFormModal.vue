<script setup>
import { reactive, ref } from "vue"
import { GOAL_COLORS } from "~~/shared/constants.js"
import { goalSchema } from "~/schemas/goals.js"
import { useAccountsStore } from "~/stores/accounts"
import { useGoalsStore } from "~/stores/goals"
import { accountLabel } from "~/utils/format.js"
import { centavosToInput, sanitizeAmountInput, toCentavos } from "~/utils/money.js"
import { tomorrowISO } from "~/utils/goals.js"
import { validate } from "~/utils/validation.js"

const props = defineProps({ goal: { type: Object, default: null } }) // null = create
const emit = defineEmits(["close", "saved"])
const accounts = useAccountsStore()
const goals = useGoalsStore()

const form = reactive({
  name: props.goal?.name ?? "",
  accountId: props.goal?.accountId ?? accounts.activeItems[0]?.id ?? "",
  targetAmount: props.goal ? centavosToInput(props.goal.targetAmount) : "",
  targetDate: props.goal?.targetDate ?? "",
  iconColor: props.goal?.iconColor ?? "red",
})
const errors = ref({})
const banner = ref("")
const saving = ref(false)

async function save() {
  banner.value = ""
  const checked = validate(goalSchema, form)
  errors.value = checked.errors
  if (!checked.success) return
  saving.value = true
  try {
    const input = { ...checked.data, targetAmount: toCentavos(checked.data.targetAmount) }
    const saved = props.goal ? await goals.update(props.goal.id, input) : await goals.create(input)
    emit("saved", { goal: saved, editing: Boolean(props.goal) })
  } catch (error) {
    errors.value = error.fields ?? {}
    banner.value = error.fields ? "" : error.message
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <BaseModal :title="goal ? 'Edit savings goal' : 'Create a savings goal'" @close="emit('close')">
    <form novalidate @submit.prevent="save">
      <div v-if="banner" class="error-banner" role="alert">× <span>{{ banner }}</span></div>
      <BaseField v-model="form.name" label="Goal name" placeholder="e.g. Graduation trip" :max-length="60" autocomplete="off" :error="errors.name" />
      <label class="field">
        <span>Linked account</span>
        <select v-model="form.accountId">
          <option v-for="a in accounts.items" :key="a.id" :value="a.id">{{ accountLabel(a) }}</option>
        </select>
        <small v-if="errors.accountId" role="alert">{{ errors.accountId }}</small>
      </label>
      <div class="form-row">
        <BaseField :model-value="form.targetAmount" label="Target amount" placeholder="₱0.00" inputmode="decimal" :error="errors.targetAmount" @update:model-value="form.targetAmount = sanitizeAmountInput($event)" />
        <label class="field" :class="{ 'has-error': errors.targetDate }">
          <span>Target date</span>
          <span class="field-control"><input v-model="form.targetDate" type="date" :min="tomorrowISO()" :aria-invalid="errors.targetDate ? 'true' : undefined" /></span>
          <small v-if="errors.targetDate" role="alert">{{ errors.targetDate }}</small>
        </label>
      </div>
      <div class="color-picker" role="radiogroup" aria-label="Icon color">
        <span>Icon color</span>
        <div>
          <button v-for="color in GOAL_COLORS" :key="color" type="button" role="radio" :aria-checked="form.iconColor === color" :aria-label="`${color} icon color`" :class="[color, { selected: form.iconColor === color }]" @click="form.iconColor = color" />
        </div>
      </div>
      <BaseButton type="submit" class="full" :loading="saving">{{ goal ? "Save changes" : "Create goal" }}</BaseButton>
    </form>
  </BaseModal>
</template>
