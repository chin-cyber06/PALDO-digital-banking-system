<script setup>
import { computed } from "vue"
import { accountLabel } from "~/utils/format.js"
import { formatMoney } from "~/utils/money.js"

// Confirmation for cancelling a savings goal. Purely presentational: the parent runs the
// request (goals store) and passes loading/error back in.
const props = defineProps({
  goal: { type: Object, required: true },
  account: { type: Object, default: null }, // the goal's linked account (accounts store), when loaded
  loading: { type: Boolean, default: false },
  error: { type: String, default: "" },
  disabled: { type: Boolean, default: false }, // e.g. offline
})
const emit = defineEmits(["close", "confirm"])

const hasSavings = computed(() => props.goal.savedAmount > 0)
const accountName = computed(() => (props.account ? accountLabel(props.account) : "linked"))
</script>

<template>
  <BaseModal title="Cancel this goal?" @close="emit('close')">
    <p v-if="hasSavings">The {{ formatMoney(goal.savedAmount) }} you've saved will be returned to your {{ accountName }} account. This can't be undone.</p>
    <p v-else>This goal has no savings to return. Are you sure you want to cancel this goal?</p>
    <div v-if="error" class="error-banner" role="alert">× <span>{{ error }}</span></div>
    <div class="modal-actions">
      <BaseButton variant="secondary" :disabled="loading" @click="emit('close')">Keep goal</BaseButton>
      <BaseButton variant="danger" :loading="loading" :disabled="disabled" @click="emit('confirm')">{{ hasSavings ? "Cancel goal & refund" : "Cancel goal" }}</BaseButton>
    </div>
  </BaseModal>
</template>
