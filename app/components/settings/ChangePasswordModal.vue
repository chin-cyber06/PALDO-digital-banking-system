<script setup>
import { reactive, ref } from "vue"
import { validateChangePassword } from "~/schemas/profile.js"
import { useT } from "~/composables/useT.js"
import { useSessionStore } from "~/stores/session"
import { useUiStore } from "~/stores/ui"

const emit = defineEmits(["close"])
const session = useSessionStore()
const ui = useUiStore()
const t = useT()

const form = reactive({ currentPassword: "", newPassword: "", confirm: "" })
const errors = ref({})
const banner = ref("")
const saving = ref(false)

async function submit() {
  banner.value = ""
  const checked = validateChangePassword(form)
  errors.value = checked.errors
  if (!checked.success) return
  saving.value = true
  try {
    await session.changePassword({ currentPassword: form.currentPassword, newPassword: form.newPassword })
    ui.notify("Password changed successfully")
    emit("close")
  } catch (error) {
    errors.value = error.fields ?? {}
    banner.value = error.fields ? "" : error.message
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <BaseModal :title="t('security.changePassword')" @close="emit('close')">
    <form novalidate @submit.prevent="submit">
      <div v-if="banner" class="error-banner" role="alert">× <span>{{ banner }}</span></div>
      <BaseField v-model="form.currentPassword" label="Current password" type="password" reveal autocomplete="current-password" :error="errors.currentPassword" />
      <BaseField v-model="form.newPassword" label="New password" type="password" reveal autocomplete="new-password" :error="errors.newPassword" />
      <PasswordStrength :password="form.newPassword" />
      <BaseField v-model="form.confirm" label="Confirm new password" type="password" reveal autocomplete="new-password" :error="errors.confirm" />
      <BaseButton type="submit" class="full" :loading="saving" :disabled="!ui.online">Update password</BaseButton>
    </form>
  </BaseModal>
</template>
