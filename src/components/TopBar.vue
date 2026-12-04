<script setup>
import ColorStripe from "./ColorStripe.vue";

defineProps({
  product: { type: String, required: true },
  step: { type: Number, required: true },
  total: { type: Number, default: 3 },
  backLabel: { type: String, default: "" },
  decisions: { type: Array, required: true },
});
defineEmits(["back"]);
</script>

<template>
  <header class="topbar">
    <div class="topbar__row">
      <button v-if="backLabel" type="button" class="topbar__back" @click="$emit('back')">
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" stroke-width="2" /></svg>
        {{ backLabel }}
      </button>
      <p class="topbar__name">{{ product }}</p>
      <p class="topbar__step">
        <span class="sr-only">Etapa {{ step }} de {{ total }}</span>
        <span
          v-for="i in total"
          :key="i"
          class="topbar__dot"
          :class="{ 'is-done': i < step, 'is-current': i === step }"
          aria-hidden="true"
        ></span>
      </p>
    </div>
    <ColorStripe :decisions="decisions" />
  </header>
</template>
