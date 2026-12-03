<script setup>
import { ref } from "vue"
import { useT } from "~/composables/useT.js"
import { useSessionStore } from "~/stores/session"
import { useSettingsStore } from "~/stores/settings"
import { useUiStore } from "~/stores/ui"
import { formatDate } from "~/utils/format.js"

const session = useSessionStore()
const settings = useSettingsStore()
const ui = useUiStore()
const t = useT()

const passwordOpen = ref(false)
const confirm = ref(null) // { type: "one", session } | { type: "others" }
const working = ref(false)
const toggles = ["twoFactor", "biometric", "loginAlerts"]

async function changeToggle(key, value) {
  try {
    await settings.setSecurity(key, value)
    ui.notify(t("security.saved"))
  } catch (error) {
    ui.notifyError(error.message)
  }
}

async function runConfirmed() {
  working.value = true
  try {
    if (confirm.value.type === "one") {
      await settings.revokeSession(confirm.value.session.id)
      ui.notify(t("security.deviceRevoked"))
    } else {
      await settings.revokeOthers()
      ui.notify(t("security.othersRevoked"))
    }
    confirm.value = null
  } catch (error) {
    ui.notifyError(error.message)
  } finally {
    working.value = false
  }
}
</script>

<template>
  <div>
    <SectionTitle :title="t('security.title')" />
    <div v-if="!settings.security" aria-busy="true"><div v-for="n in 3" :key="n" class="skeleton" /></div>
    <template v-else>
      <BaseToggle v-for="key in toggles" :key="key" :model-value="settings.security[key]" :label="t(`security.${key}`)" :description="t(`security.${key}.desc`)" :disabled="!ui.online" @update:model-value="changeToggle(key, $event)" />
      <p class="coming-soon-note">{{ t("security.soon") }}</p>
    </template>

    <div class="security-note">
      <span><AppIcon name="check" /></span>
      <div><strong>{{ t("security.passwordOk") }}</strong><small>{{ t("security.passwordChanged", { date: formatDate(session.user.lastPasswordChange) }) }}</small></div>
      <BaseButton variant="secondary" :arrow="false" @click="passwordOpen = true">{{ t("security.changePassword") }}</BaseButton>
    </div>

    <SectionTitle :title="t('security.sessions')" />
    <div v-if="settings.status === 'error'" class="error-banner" role="alert">× <span>{{ settings.error }} <button type="button" class="inline-link" @click="settings.fetchAll()">Retry</button></span></div>
    <div v-else-if="settings.isLoading && !settings.sessions.length" aria-busy="true"><div v-for="n in 3" :key="n" class="skeleton" /></div>
    <div v-else class="session-list">
      <div v-for="s in settings.sessions" :key="s.id" class="session-row">
        <span class="session-device"><AppIcon name="card" /></span>
        <div>
          <strong>{{ s.device }}</strong>
          <small>{{ t("security.sessionMeta", { ip: s.ip, created: formatDate(s.createdAt), expires: formatDate(s.expiresAt) }) }}</small>
        </div>
        <span v-if="s.current && s.status === 'active'" class="badge active">{{ t("security.current") }}</span>
        <StatusBadge v-else-if="s.status === 'revoked'" status="revoked" />
        <button v-else type="button" class="text-btn" :disabled="!ui.online" @click="confirm = { type: 'one', session: s }">{{ t("security.logoutDevice") }}</button>
      </div>
    </div>
    <BaseButton variant="secondary" :arrow="false" :disabled="!settings.otherActiveSessions.length || !ui.online" @click="confirm = { type: 'others' }">{{ t("security.logoutOthers") }}</BaseButton>
    <p v-if="!settings.otherActiveSessions.length && settings.sessions.length" class="coming-soon-note">{{ t("security.noOthers") }}</p>

    <ChangePasswordModal v-if="passwordOpen" @close="passwordOpen = false" />
    <BaseModal v-if="confirm" :title="confirm.type === 'one' ? t('security.revokeTitle') : t('security.logoutOthers') + '?'" @close="confirm = null">
      <p>{{ confirm.type === "one" ? t("security.revokeText") : t("security.logoutOthers") + ". " + t("security.revokeText") }}</p>
      <div class="modal-actions">
        <BaseButton variant="secondary" @click="confirm = null">{{ t("common.cancel") }}</BaseButton>
        <BaseButton variant="danger" :loading="working" @click="runConfirmed">{{ confirm.type === "one" ? t("security.logoutDevice") : t("security.logoutOthers") }}</BaseButton>
      </div>
    </BaseModal>
  </div>
</template>
