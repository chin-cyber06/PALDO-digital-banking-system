<script setup>
import { computed, onMounted, ref } from "vue"
import { useAdminStore } from "~/stores/admin"
import { useUiStore } from "~/stores/ui"

definePageMeta({ middleware: "admin" })
const admin = useAdminStore()
const ui = useUiStore()

const formOpen = ref(false)
const editing = ref(null)

onMounted(() => admin.fetchAll())
const firstLoad = computed(() => !admin.categories.length && !["success", "error"].includes(admin.status))
const billerCount = (id) => admin.billers.filter((b) => b.categoryId === id).length

function openForm(category = null) {
  editing.value = category
  formOpen.value = true
}
function onSaved({ editing: wasEditing }) {
  formOpen.value = false
  ui.notify(wasEditing ? "Category updated" : "Category created")
}
</script>

<template>
  <div class="page">
    <header class="page-heading">
      <div><p>ADMINISTRATION</p><h1>Manage Bill Categories</h1><span>Maintain unique category names and customer-facing icons.</span></div>
      <BaseButton :disabled="!ui.online" @click="openForm()"><AppIcon name="plus" /> Add category</BaseButton>
    </header>

    <div v-if="admin.error" class="error-banner" role="alert">× <span>We couldn’t load categories. {{ admin.error }} <button type="button" class="inline-link" @click="admin.fetchAll()">Retry</button></span></div>
    <div v-else-if="firstLoad" aria-busy="true"><div v-for="n in 4" :key="n" class="skeleton" /></div>
    <div v-else class="admin-category-list">
      <BaseCard v-for="c in admin.categories" :key="c.id" class="admin-category-card">
        <span aria-hidden="true">{{ c.icon }}</span>
        <div><strong>{{ c.name }}</strong><small>{{ billerCount(c.id) }} {{ billerCount(c.id) === 1 ? "biller" : "billers" }} · Visible in Bills</small></div>
        <BaseButton variant="secondary" :arrow="false" :disabled="!ui.online" @click="openForm(c)">Edit</BaseButton>
      </BaseCard>
    </div>

    <CategoryFormModal v-if="formOpen" :category="editing" @close="formOpen = false" @saved="onSaved" />
  </div>
</template>
