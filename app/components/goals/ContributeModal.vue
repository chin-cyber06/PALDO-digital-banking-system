<script setup>
import { computed, ref } from "vue"
import { contributionSchema } from "~/schemas/goals.js"
import { useAccountsStore } from "~/stores/accounts"
import { useGoalsStore } from "~/stores/goals"
import { useUiStore } from "~/stores/ui"
import { accountLabel } from "~/utils/format.js"
import { goalProgress } from "~/utils/goals.js"
import { centavosToInput, formatMoney, sanitizeAmountInput, toCentavos } from "~/utils/money.js"
import { validate } from "~/utils/validation.js"

const props = defineProps({ goal: { type: Object, required: true } })
const emit = defineEmits(["close", "done"])
const accounts = useAccountsStore()
const goals = useGoalsStore()
const ui = useUiStore()

const newKey = () => globalThis.crypto?.randomUUID?.() ?? `idem-${Date.now()}-${Math.random().toString(36).slice(2)}`
const idempotencyKey = newKey()

const accountId = ref(accounts.activeItems.find((a) => a.id === props.goal.accountId)?.id ?? accounts.activeItems[0]?.id ?? "")
const amount = ref("")
const error = ref("")
const submitting = ref(false)

const account = computed(() => accounts.byId(accountId.value))
const remaining = computed(() => goalProgress(props.goal).remaining)

async function submit() {
  if (submitting.value) return
  error.value = ""
  if (!account.value || account.value.status !== "active") { error.value = "Choose an active account."; return }
  const checked = validate(contributionSchema, { amount: amount.value })
  if (!checked.success) { error.value = checked.errors.amount; return }
  const cents = toCentavos(amount.value)
  if (cents > account.value.balance) { error.value = "Insufficient funds in the selected account."; return }
  if (!ui.online) { error.value = "You’re offline. Reconnect to continue."; return }
  submitting.value = true
  try {
    const outcome = await goals.contribute({ goalId: props.goal.id, accountId: accountId.value, amount: cents, idempotencyKey })
    emit("done", { ...outcome, amount: cents })
  } catch (e) {
    error.value = e.fields?.amount ?? e.message
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <BaseModal :title="`Add money to ${goal.name}`" @close="emit('close')">
    <form novalidate @submit.prevent="submit">
      <label class="field">
        <span>From account</span>
        <select v-model="accountId">
          <option v-for="a in accounts.items" :key="a.id" :value="a.id" :disabled="a.status !== 'active'">{{ accountLabel(a) }} · {{ formatMoney(a.balance) }}{{ a.status !== "active" ? ` · ${a.status}` : "" }}</option>
        </select>
      </label>
      <BaseField :model-value="amount" label="Contribution amount" placeholder="₱0.00" inputmode="decimal" :error="error" @update:model-value="amount = sanitizeAmountInput($event); error = ''" />
      <p v-if="remaining > 0" class="remaining-note">
        {{ formatMoney(remaining) }} left to reach your goal.
        <button type="button" class="inline-link" @click="amount = centavosToInput(remaining)">Add the full amount</button>
      </p>
      <BaseButton type="submit" class="full" :loading="submitting" :disabled="!account || account.status !== 'active'">Add to goal</BaseButton>
    </form>
  </BaseModal>
</template>
