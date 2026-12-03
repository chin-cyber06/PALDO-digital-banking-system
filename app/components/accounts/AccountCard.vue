<script setup>
defineProps({
  account: { type: Object, required: true },
  primary: { type: Boolean, default: false }, // first card gets the gradient peso symbol
  selected: { type: Boolean, default: false },
})
</script>

<template>
  <BaseCard class="account-card" :class="{ selected }" clickable :aria-label="`${account.accountType} account ending ${account.accountNumber.slice(-4)}`">
    <span class="account-symbol" :class="{ light: !primary }">
      <template v-if="primary">₱</template><AppIcon v-else name="card" />
    </span>
    <div>
      <small>{{ account.accountType.toUpperCase() }} • {{ account.accountNumber.slice(-4) }}</small>
      <h3><BalanceValue :value="account.balance" /></h3>
      <p><StatusBadge :status="account.status" /> Available balance</p>
    </div>
    <AppIcon name="arrow" />
  </BaseCard>
</template>
