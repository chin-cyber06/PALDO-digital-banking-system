<script setup>
import { ref } from "vue"
import { useFocusTrap } from "~/composables/useFocusTrap.js"

defineProps({ goal: { type: Object, required: true } })
const emit = defineEmits(["close"])
const card = ref(null)
useFocusTrap(card, { onEscape: () => emit("close") })
</script>

<template>
  <Teleport to="body">
    <div class="celebration-backdrop">
      <div ref="card" class="celebration-card" role="dialog" aria-modal="true" aria-label="Goal completed" tabindex="-1">
        <div class="confetti" aria-hidden="true"><i v-for="n in 18" :key="n" :style="{ left: `${(n * 5.4) % 100}%`, animationDelay: `${(n * 0.13) % 0.9}s` }" /></div>
        <span class="celebration-check"><AppIcon name="check" :size="46" /></span>
        <p>GOAL COMPLETED</p>
        <h2>{{ goal.name }}</h2>
        <p>You reached 100%. Every contribution brought you here.</p>
        <BaseButton @click="emit('close')">Celebrate</BaseButton>
      </div>
    </div>
  </Teleport>
</template>
