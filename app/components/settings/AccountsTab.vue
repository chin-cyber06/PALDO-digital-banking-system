<script setup>
import { useT } from "~/composables/useT.js"
import { useAccountsStore } from "~/stores/accounts"
import { formatDateTime } from "~/utils/format.js"

const accounts = useAccountsStore()
const t = useT()
</script>

<template>
  <div>
    <SectionTitle :title="t('accounts.title')" />
    <div v-if="!accounts.items.length && accounts.status !== 'error'" aria-busy="true"><div v-for="n in 3" :key="n" class="skeleton" /></div>
    <div v-else-if="accounts.error" class="error-banner" role="alert">× <span>{{ accounts.error }}</span></div>
    <div v-for="account in accounts.items" :key="account.id" class="settings-account">
      <span class="account-symbol"><AppIcon name="card" /></span>
      <div>
        <small>{{ account.accountType.toUpperCase() }}</small>
        <strong>•••• •••• •••• {{ account.accountNumber.slice(-4) }}</strong>
        <p>PHP · <StatusBadge :status="account.status" /></p>
        <p>{{ t("accounts.updated", { date: formatDateTime(account.updatedAt) }) }}</p>
      </div>
      <b><BalanceValue :value="account.balance" /></b>
    </div>
    <p class="coming-soon-note">{{ t("accounts.note") }}</p>
  </div>
</template>
