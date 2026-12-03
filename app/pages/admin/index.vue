<script setup>
import { computed, onMounted } from "vue"
import { useAdminStore } from "~/stores/admin"

definePageMeta({ middleware: "admin" })
const admin = useAdminStore()
onMounted(() => admin.fetchAll())

const firstLoad = computed(() => !admin.billers.length && !["success", "error"].includes(admin.status))
const metrics = computed(() => [
  ["bills", "Active billers", admin.activeBillers],
  ["close", "Inactive billers", admin.inactiveBillers],
  ["more", "Bill categories", admin.categories.length],
])
</script>

<template>
  <div class="page">
    <header class="page-heading">
      <div><p>ADMINISTRATION</p><h1>Admin dashboard</h1><span>Manage PALDO bill categories and payment destinations.</span></div>
    </header>

    <div v-if="admin.error" class="error-banner" role="alert">× <span>We couldn’t load the catalogue. {{ admin.error }} <button type="button" class="inline-link" @click="admin.fetchAll()">Retry</button></span></div>
    <div v-else-if="firstLoad" class="admin-metrics" aria-busy="true"><div v-for="n in 3" :key="n" class="skeleton" style="height: 94px" /></div>
    <div v-else class="admin-metrics">
      <BaseCard v-for="[icon, label, value] in metrics" :key="label" class="admin-metric">
        <span><AppIcon :name="icon" /></span>
        <div><small>{{ label }}</small><strong>{{ value }}</strong></div>
      </BaseCard>
    </div>

    <SectionTitle title="Quick links" />
    <div class="admin-quick-links">
      <NuxtLink to="/admin/billers"><span><AppIcon name="bills" /></span><div><strong>Manage billers</strong><small>Add, edit, activate, or deactivate billers.</small></div><b>›</b></NuxtLink>
      <NuxtLink to="/admin/categories"><span><AppIcon name="more" /></span><div><strong>Manage bill categories</strong><small>Edit category names and icons.</small></div><b>›</b></NuxtLink>
    </div>
  </div>
</template>
