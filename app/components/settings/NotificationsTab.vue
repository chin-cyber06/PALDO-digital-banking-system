<script setup>
import { useT } from "~/composables/useT.js"
import { useSettingsStore } from "~/stores/settings"
import { useUiStore } from "~/stores/ui"

const settings = useSettingsStore()
const ui = useUiStore()
const t = useT()

const rows = [
  ["email", "channelHint"], ["sms", "channelHint"], ["push", "channelHint"],
  ["transactionAlerts", "activityHint"], ["billReminders", "activityHint"], ["promotions", "activityHint"],
]

async function change(key, value) {
  try {
    await settings.setNotificationPref(key, value)
    ui.notify(t("notif.saved"))
  } catch (error) {
    ui.notifyError(error.message)
  }
}
</script>

<template>
  <div>
    <SectionTitle :title="t('notif.title')" />
    <div v-if="!settings.notificationPrefs" aria-busy="true"><div v-for="n in 4" :key="n" class="skeleton" /></div>
    <template v-else>
      <BaseToggle v-for="[key, hint] in rows" :key="key" :model-value="settings.notificationPrefs[key]" :label="t(`notif.${key}`)" :description="t(`notif.${hint}`)" :disabled="!ui.online" @update:model-value="change(key, $event)" />
    </template>
  </div>
</template>
