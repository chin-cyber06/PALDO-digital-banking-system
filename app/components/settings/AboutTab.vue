<script setup>
import { APP_VERSION, TAGLINE } from "~~/config/app.js"
import { useT } from "~/composables/useT.js"

const t = useT()
</script>

<template>
  <div class="about-card">
    <PaldoLogo />
    <h2>{{ TAGLINE }}</h2>
    <p>{{ t("about.text", { version: APP_VERSION }) }}</p>
  </div>
</template>
