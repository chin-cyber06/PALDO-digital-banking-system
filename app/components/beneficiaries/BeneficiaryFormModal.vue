<script setup>
import { reactive, ref } from "vue"
import { beneficiarySchema } from "~/schemas/beneficiary.js"
import { useBeneficiariesStore } from "~/stores/beneficiaries"
import { validate } from "~/utils/validation.js"

const props = defineProps({ item: { type: Object, default: null } }) // null = add, object = edit
const emit = defineEmits(["close", "saved"])

const beneficiaries = useBeneficiariesStore()
const form = reactive({
  name: props.item?.name ?? "",
  nickname: props.item?.nickname ?? "",
  accountNumber: props.item?.accountNumber ?? "",
  bankName: props.item?.bankName ?? "",
})
const errors = ref({})
const banner = ref("")
const saving = ref(false)

async function save() {
  banner.value = ""
  const checked = validate(beneficiarySchema, form)
  errors.value = checked.errors
  if (!checked.success) return
  saving.value = true
  try {
    const saved = props.item ? await beneficiaries.update(props.item.id, checked.data) : await beneficiaries.add(checked.data)
    emit("saved", { saved, editing: Boolean(props.item) })
  } catch (error) {
    errors.value = error.fields ?? {}
    banner.value = error.fields ? "" : error.message
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <BaseModal :title="item ? 'Edit beneficiary' : 'Add beneficiary'" @close="emit('close')">
    <form novalidate @submit.prevent="save">
      <div v-if="banner" class="error-banner" role="alert">× <span>{{ banner }}</span></div>
      <BaseField v-model="form.name" label="Name" autocomplete="off" :error="errors.name" />
      <BaseField v-model="form.nickname" label="Nickname" autocomplete="off" :error="errors.nickname" />
      <BaseField :model-value="form.accountNumber" label="Account number" inputmode="numeric" :max-length="16" :error="errors.accountNumber" @update:model-value="form.accountNumber = $event.replace(/\D/g, '')" />
      <BaseField v-model="form.bankName" label="Bank name" autocomplete="off" :error="errors.bankName" />
      <BaseButton type="submit" class="full" :loading="saving">Save beneficiary</BaseButton>
    </form>
  </BaseModal>
</template>
