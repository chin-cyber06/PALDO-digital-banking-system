<script setup>
import { computed, onMounted, ref } from "vue"
import { useAdminStore } from "~/stores/admin"
import { useUiStore } from "~/stores/ui"
import { formatMoney } from "~/utils/money.js"

definePageMeta({ middleware: "admin" })
const admin = useAdminStore()
const ui = useUiStore()

const formOpen = ref(false)
const editing = ref(null)
const statusTarget = ref(null)
const changing = ref(false)

onMounted(() => admin.fetchAll())
const firstLoad = computed(() => !admin.billers.length && !["success", "error"].includes(admin.status))

function openForm(biller = null) {
  editing.value = biller
  formOpen.value = true
}
function onSaved({ editing: wasEditing }) {
  formOpen.value = false
  ui.notify(wasEditing ? "Biller updated" : "Biller added")
}
async function confirmStatus() {
  const next = statusTarget.value.status === "active" ? "inactive" : "active"
  changing.value = true
  try {
    await admin.setBillerStatus(statusTarget.value.id, next)
    ui.notify(`${statusTarget.value.name} is now ${next}`)
    statusTarget.value = null
  } catch (error) {
    ui.notifyError(error.message)
  } finally {
    changing.value = false
  }
}
</script>

<template>
  <div class="page">
    <header class="page-heading">
      <div><p>ADMINISTRATION</p><h1>Manage Billers</h1><span>Maintain customer bill payment destinations and categories.</span></div>
      <div class="admin-actions">
        <NuxtLink to="/admin/categories" class="btn btn-secondary">Manage categories</NuxtLink>
        <BaseButton :disabled="!ui.online || !admin.categories.length" @click="openForm()"><AppIcon name="plus" /> Add biller</BaseButton>
      </div>
    </header>

    <div v-if="admin.error" class="error-banner" role="alert">× <span>We couldn’t load billers. {{ admin.error }} <button type="button" class="inline-link" @click="admin.fetchAll()">Retry</button></span></div>
    <div v-else-if="firstLoad" aria-busy="true"><div v-for="n in 5" :key="n" class="skeleton" /></div>
    <BaseCard v-else class="admin-table">
      <div class="admin-table-head"><span>Biller</span><span>Category</span><span>Reference label</span><span>Status</span><span>Actions</span></div>
      <div v-for="b in admin.billers" :key="b.id" class="admin-table-row">
        <strong>{{ b.name }}<small>{{ formatMoney(b.minAmount) }}–{{ formatMoney(b.maxAmount) }}</small></strong>
        <span>{{ b.category }}</span>
        <span>{{ b.referenceLabel }}</span>
        <StatusBadge :status="b.status" />
        <div>
          <button type="button" class="text-btn" :disabled="!ui.online" @click="openForm(b)">Edit</button>
          <button type="button" class="text-btn" :disabled="!ui.online" @click="statusTarget = b">{{ b.status === "active" ? "Deactivate" : "Activate" }}</button>
        </div>
      </div>
      <div v-if="!admin.billers.length" class="empty"><div>₱</div><h3>No billers yet</h3><p>Add a biller so customers can pay bills.</p></div>
    </BaseCard>

    <BillerFormModal v-if="formOpen" :biller="editing" @close="formOpen = false" @saved="onSaved" />
    <BaseModal v-if="statusTarget" :title="`${statusTarget.status === 'active' ? 'Deactivate' : 'Activate'} biller?`" @close="statusTarget = null">
      <p>This changes whether customers can see and pay {{ statusTarget.name }}.</p>
      <div class="modal-actions">
        <BaseButton variant="secondary" @click="statusTarget = null">Cancel</BaseButton>
        <BaseButton variant="danger" :loading="changing" @click="confirmStatus">Confirm</BaseButton>
      </div>
    </BaseModal>
  </div>
</template>
