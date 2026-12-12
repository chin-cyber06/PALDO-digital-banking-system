<script setup>
import { computed, reactive, ref } from "vue"
import { profileSchema } from "~/schemas/profile.js"
import { useDemoMode } from "~/composables/useDemoMode.js"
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
const demo = useDemoMode() // the demo backend can't rename users

const fields = ["username", "fullName", "email", "phone", "dateOfBirth", "address"]
const read = (user) => Object.fromEntries(fields.map((key) => [key, user?.[key] ?? ""])) // user is null for a moment while logging out
const form = reactive(read(session.user))
const errors = ref({})
const banner = ref("")
const saving = ref(false)

const dirty = computed(() => fields.some((key) => form[key] !== (session.user?.[key] ?? "")))
const memberSince = computed(() =>
  new Date(session.user?.createdAt).toLocaleDateString(prefs.language === "fil" ? "fil-PH" : "en-PH", { month: "long", year: "numeric" }),
)

async function save() {
  banner.value = ""
  const values = { ...form, username: form.username.trim() }
  // Only check and send the username when it was actually changed: it must not block saving
  // other fields (e.g. an older account whose username doesn't match the 4-20 rule).
  const usernameChanged = values.username !== session.user.username
  const checked = validate(usernameChanged ? profileSchema : profileSchema.omit({ username: true }), values)
  errors.value = checked.errors
  if (!checked.success) return
  const payload = { ...checked.data }
  if (usernameChanged) payload.username = values.username
  else delete payload.username
  saving.value = true
  try {
    await session.updateProfile(payload)
    Object.assign(form, read(session.user)) // shows exactly what the server saved
    // The server may store the username differently from what was typed (e.g. lowercased).
    if (usernameChanged && session.user.username !== values.username) ui.notify(t("profile.usernameSavedAs", { name: session.user.username }))
    else ui.notify(t("profile.saved"))
  } catch (error) {
    if (error.fields) errors.value = error.fields
    // Backends that answer with a plain message instead of per-field errors:
    else if (usernameChanged && /username/i.test(error.message ?? "")) errors.value = { username: error.message }
    else banner.value = error.message
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div>
    <SectionTitle :title="t('tab.profile')" />
    <div class="profile-meta"><StatusBadge :status="session.user?.status" /><span>{{ t("profile.memberSince", { date: memberSince }) }}</span></div>
    <div class="avatar-edit"><div role="img" :aria-label="`${session.user?.fullName ?? ''} initials`">{{ getInitials(form.fullName || session.user?.fullName) }}</div></div>
    <form novalidate @submit.prevent="save">
      <div v-if="banner" class="error-banner" role="alert">× <span>{{ banner }}</span></div>
      <div class="form-row">
        <BaseField v-model="form.fullName" :label="t('field.fullName')" autocomplete="name" :error="errors.fullName" />
        <BaseField v-model="form.username" :label="t('field.username')" autocomplete="username" :disabled="demo" :error="errors.username" />
      </div>
      <p class="field-note">{{ t(demo ? "profile.usernameDemo" : "profile.usernameNote") }}</p>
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
