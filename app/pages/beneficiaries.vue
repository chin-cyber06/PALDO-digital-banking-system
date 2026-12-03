<script setup>
import { computed, onMounted, ref } from "vue"
import { useBeneficiariesStore } from "~/stores/beneficiaries"
import { useUiStore } from "~/stores/ui"

const beneficiaries = useBeneficiariesStore()
const ui = useUiStore()

const search = ref("")
const formOpen = ref(false)
const editing = ref(null)
const deleteTarget = ref(null)
const deleting = ref(false)

onMounted(() => beneficiaries.fetchAll())

const filtered = computed(() => beneficiaries.items.filter((b) => `${b.name} ${b.nickname} ${b.bankName}`.toLowerCase().includes(search.value.trim().toLowerCase())))
const firstLoad = computed(() => !beneficiaries.items.length && !["success", "error"].includes(beneficiaries.status))
const initials = (name) => name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase()

function openForm(item = null) {
  editing.value = item
  formOpen.value = true
}
function onSaved({ editing: wasEditing }) {
  formOpen.value = false
  ui.notify(wasEditing ? "Beneficiary updated" : "Beneficiary added")
}
async function confirmDelete() {
  deleting.value = true
  try {
    await beneficiaries.remove(deleteTarget.value.id)
    ui.notify("Beneficiary removed")
    deleteTarget.value = null
  } catch (error) {
    ui.notifyError(error.message)
  } finally {
    deleting.value = false
  }
}
</script>

<template>
  <div class="page">
    <header class="page-heading">
      <div><p>RECIPIENTS</p><h1>Beneficiaries</h1><span>Manage the people and accounts you send money to.</span></div>
      <BaseButton :disabled="!ui.online" @click="openForm()"><AppIcon name="plus" /> Add beneficiary</BaseButton>
    </header>

    <BaseCard class="beneficiary-manager">
      <label class="search-box"><AppIcon name="search" /><input v-model="search" type="search" placeholder="Search name, nickname, or bank" aria-label="Search beneficiaries" /></label>

      <div v-if="beneficiaries.error" class="error-banner" role="alert" style="margin-top: 14px">
        × <span>We couldn’t load your beneficiaries. {{ beneficiaries.error }} <button type="button" class="inline-link" @click="beneficiaries.fetchAll()">Retry</button></span>
      </div>
      <div v-else-if="firstLoad" aria-busy="true" style="margin-top: 14px"><div v-for="n in 4" :key="n" class="skeleton" /></div>
      <div v-else-if="filtered.length" class="managed-beneficiary-list">
        <div v-for="b in filtered" :key="b.id" class="managed-beneficiary">
          <span aria-hidden="true">{{ initials(b.name) }}</span>
          <div><strong>{{ b.name }}</strong><small>{{ b.nickname }} · {{ b.bankName }} · •••• {{ b.accountNumber.slice(-4) }}</small></div>
          <div class="beneficiary-actions">
            <button type="button" :disabled="!ui.online" @click="navigateTo({ path: '/transfer', query: { to: b.id } })">Send money</button>
            <button type="button" :disabled="!ui.online" @click="openForm(b)">Edit</button>
            <button type="button" :disabled="!ui.online" @click="deleteTarget = b">Delete</button>
          </div>
        </div>
      </div>
      <div v-else class="empty">
        <div>₱</div>
        <h3>{{ beneficiaries.items.length ? "No matches" : "No beneficiaries yet" }}</h3>
        <p>{{ beneficiaries.items.length ? "Try a different name, nickname or bank." : "Save the people you send money to so transfers take seconds." }}</p>
      </div>
    </BaseCard>

    <BeneficiaryFormModal v-if="formOpen" :item="editing" @close="formOpen = false" @saved="onSaved" />
    <BaseModal v-if="deleteTarget" title="Delete beneficiary?" @close="deleteTarget = null">
      <p>Remove {{ deleteTarget.name }} from your saved beneficiaries? Past receipts will not change.</p>
      <div class="modal-actions">
        <BaseButton variant="secondary" @click="deleteTarget = null">Cancel</BaseButton>
        <BaseButton variant="danger" :loading="deleting" @click="confirmDelete">Delete</BaseButton>
      </div>
    </BaseModal>
  </div>
</template>
