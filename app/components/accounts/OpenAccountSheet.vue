<script setup>
import { ref } from "vue"
import { useFocusTrap } from "~/composables/useFocusTrap.js"

defineProps({ busy: { type: Boolean, default: false } })
const emit = defineEmits(["close", "choose"])
const sheet = ref(null)
useFocusTrap(sheet, { onEscape: () => emit("close") })
</script>

<template>
  <Teleport to="body">
    <div class="sheet-backdrop" @mousedown.self="emit('close')">
      <div ref="sheet" class="more-sheet" role="dialog" aria-modal="true" aria-label="Open new account" tabindex="-1">
        <div class="sheet-handle" />
        <div class="modal-head">
          <h3>Open new account</h3>
          <button type="button" class="icon-btn" aria-label="Close" @click="emit('close')"><AppIcon name="close" /></button>
        </div>
        <p>Choose the account type that fits your needs.</p>
        <button type="button" class="sheet-option" :disabled="busy" @click="emit('choose', 'savings')">
          <span class="account-symbol">₱</span><strong>Savings account</strong><b>›</b>
        </button>
        <button type="button" class="sheet-option" :disabled="busy" @click="emit('choose', 'checking')">
          <span class="account-symbol"><AppIcon name="card" /></span><strong>Checking account</strong><b>›</b>
        </button>
      </div>
    </div>
  </Teleport>
</template>
