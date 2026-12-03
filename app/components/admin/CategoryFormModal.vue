<script setup>
import { reactive, ref } from "vue"
import { CATEGORY_ICONS } from "~~/shared/constants.js"
import { categorySchema } from "~/schemas/admin.js"
import { useAdminStore } from "~/stores/admin"
import { validate } from "~/utils/validation.js"

const props = defineProps({ category: { type: Object, default: null } }) // null = add
const emit = defineEmits(["close", "saved"])
const admin = useAdminStore()

const form = reactive({ name: props.category?.name ?? "", icon: props.category?.icon ?? CATEGORY_ICONS[0][0] })
const errors = ref({})
const banner = ref("")
const saving = ref(false)

async function save() {
  banner.value = ""
  const checked = validate(categorySchema, form)
  errors.value = checked.errors
  if (!checked.success) return
  saving.value = true
  try {
    const saved = await admin.saveCategory(props.category?.id ?? null, checked.data)
    emit("saved", { saved, editing: Boolean(props.category) })
  } catch (error) {
    errors.value = error.fields ?? {}
    banner.value = error.fields ? "" : error.message
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <BaseModal :title="category ? 'Edit bill category' : 'Add bill category'" @close="emit('close')">
    <form novalidate @submit.prevent="save">
      <div v-if="banner" class="error-banner" role="alert">× <span>{{ banner }}</span></div>
      <BaseField v-model="form.name" label="Category name" autocomplete="off" :error="errors.name" />
      <label class="field">
        <span>Icon</span>
        <select v-model="form.icon"><option v-for="[icon, label] in CATEGORY_ICONS" :key="icon" :value="icon">{{ icon }} {{ label }}</option></select>
        <small v-if="errors.icon" role="alert">{{ errors.icon }}</small>
      </label>
      <BaseButton type="submit" class="full" :loading="saving">{{ category ? "Save changes" : "Create category" }}</BaseButton>
    </form>
  </BaseModal>
</template>
