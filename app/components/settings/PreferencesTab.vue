<script setup>
import { ref } from "vue"
import { useT } from "~/composables/useT.js"
import { usePreferencesStore } from "~/stores/preferences"
import { useSessionStore } from "~/stores/session"
import { useSettingsStore } from "~/stores/settings"
import { useUiStore } from "~/stores/ui"
import { LANGUAGES } from "~/utils/i18n.js"

const prefs = usePreferencesStore()
const settings = useSettingsStore()
const session = useSessionStore()
const ui = useUiStore()
const t = useT()
const demo = useDemoMode() // sample-data reset only exists with mock services

const resetOpen = ref(false)
const resetting = ref(false)

async function reset() {
  resetting.value = true
  try {
    await settings.resetSampleData()
    window.location.assign("/") // reload so every screen starts from the restored data
  } catch (error) {
    resetting.value = false
    resetOpen.value = false
    ui.notifyError(error.message)
  }
}
</script>

<template>
  <div>
    <SectionTitle :title="t('prefs.title')" />
    <div class="preference-row">
      <div><strong>{{ t("prefs.appearance") }}</strong><small>{{ t("prefs.appearance.desc") }}</small></div>
      <div class="theme-options" role="radiogroup" :aria-label="t('prefs.appearance')">
        <button type="button" role="radio" :aria-checked="!prefs.isDark" class="theme-choice" :class="{ active: !prefs.isDark }" @click="prefs.setTheme('light')">{{ t("prefs.light") }}</button>
        <button type="button" role="radio" :aria-checked="prefs.isDark" class="theme-choice" :class="{ active: prefs.isDark }" @click="prefs.setTheme('dark')">{{ t("prefs.dark") }}</button>
      </div>
    </div>
    <BaseToggle v-if="!session.isAdmin" :model-value="prefs.balanceHidden" :label="t('prefs.hide')" :description="t('prefs.hide.desc')" @update:model-value="prefs.setBalanceHidden($event)" />
    <div class="preference-row">
      <div><strong>{{ t("prefs.language") }}</strong><small>{{ t("prefs.language.desc") }}</small></div>
      <select :value="prefs.language" :aria-label="t('prefs.language')" @change="prefs.setLanguage($event.target.value)">
        <option v-for="[value, label] in LANGUAGES" :key="value" :value="value">{{ label }}</option>
      </select>
    </div>
    <div v-if="demo && !session.isAdmin" class="preference-row">
      <div><strong>{{ t("prefs.data") }}</strong><small>{{ t("prefs.data.desc") }}</small></div>
      <BaseButton variant="secondary" :arrow="false" :disabled="!ui.online" @click="resetOpen = true">{{ t("prefs.reset") }}</BaseButton>
    </div>

    <BaseModal v-if="resetOpen" :title="t('prefs.resetTitle')" @close="resetOpen = false">
      <p>{{ t("prefs.resetText") }}</p>
      <div class="modal-actions">
        <BaseButton variant="secondary" @click="resetOpen = false">{{ t("common.cancel") }}</BaseButton>
        <BaseButton variant="danger" :loading="resetting" @click="reset">{{ t("prefs.reset") }}</BaseButton>
      </div>
    </BaseModal>
  </div>
</template>
