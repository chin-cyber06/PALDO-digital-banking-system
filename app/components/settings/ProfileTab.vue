<script setup>
import { computed, reactive, ref } from "vue"
import { profileSchema } from "~/schemas/profile.js"
import { useT } from "~/composables/useT.js"
import { usePreferencesStore } from "~/stores/preferences"
import { useSessionStore } from "~/stores/session"
import { useUiStore } from "~/stores/ui"
import { getInitials } from "~/utils/format.js"
import { validate } from "~/utils/validation.js"

const session = useSessionStore()
const prefs = usePreferencesStore()
const ui = useUiStore()
const t = useT()

const fields = ["fullName", "email", "phone", "dateOfBirth", "address"]
const read = (user) => Object.fromEntries(fields.map((key) => [key, user[key] ?? ""]))
const form = reactive(read(session.user))
const errors = ref({})
const banner = ref("")
const saving = ref(false)

const dirty = computed(() => fields.some((key) => form[key] !== (session.user[key] ?? "")))
const memberSince = computed(() =>
  new Date(session.user.createdAt).toLocaleDateString(prefs.language === "fil" ? "fil-PH" : "en-PH", { month: "long", year: "numeric" }),
)

async function save() {
  banner.value = ""
  const checked = validate(profileSchema, form)
  errors.value = checked.errors
  if (!checked.success) return
  saving.value = true
  try {
    await session.updateProfile(checked.data)
    Object.assign(form, read(session.user))
    ui.notify(t("profile.saved"))
  } catch (error) {
    errors.value = error.fields ?? {}
    banner.value = error.fields ? "" : error.message
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div>
    <SectionTitle :title="t('tab.profile')" />
    <div class="profile-meta"><StatusBadge :status="session.user.status" /><span>{{ t("profile.memberSince", { date: memberSince }) }}</span></div>
    <div class="avatar-edit"><div role="img" :aria-label="`${session.user.fullName} initials`">{{ getInitials(form.fullName || session.user.fullName) }}</div></div>
    <form novalidate @submit.prevent="save">
      <div v-if="banner" class="error-banner" role="alert">× <span>{{ banner }}</span></div>
      <div class="form-row">
        <BaseField v-model="form.fullName" :label="t('field.fullName')" autocomplete="name" :error="errors.fullName" />
        <BaseField :model-value="session.user.username" :label="t('field.username')" disabled />
      </div>
      <p class="field-note">{{ t("profile.usernameNote") }}</p>
      <div class="form-row">
        <BaseField v-model="form.email" :label="t('field.email')" type="email" autocomplete="email" :error="errors.email" />
        <BaseField v-model="form.phone" :label="t('field.phone')" type="tel" autocomplete="tel" :error="errors.phone" />
      </div>
      <div class="form-row">
        <BaseField v-model="form.dateOfBirth" :label="t('field.dob')" type="date" autocomplete="bday" :error="errors.dateOfBirth" />
        <BaseField v-model="form.address" :label="t('field.address')" autocomplete="street-address" :error="errors.address" />
      </div>
      <BaseButton type="submit" :loading="saving" :disabled="!dirty || !ui.online">{{ t("profile.save") }}</BaseButton>
    </form>
  </div>
</template>
