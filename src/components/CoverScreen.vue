<script setup>
import { ref } from "vue";

defineProps({
  texts: { type: Object, required: true },
  coverImage: { type: String, default: "" },
});
defineEmits(["start"]);

const heading = ref(null);
const imgFailed = ref(false);
defineExpose({ focus: () => heading.value?.focus() });
</script>

<template>
  <section class="cover" aria-labelledby="cover-title">
    <img
      v-if="coverImage && !imgFailed"
      class="cover__img"
      :src="coverImage"
      alt=""
      @error="imgFailed = true"
    />
    <!-- Ilustração provisória enquanto a imagem de capa não for definida no JSON -->
    <svg v-else class="cover__art" viewBox="0 0 280 170" aria-hidden="true">
      <path d="M0 140 Q35 128 70 140 T140 140 T210 140 T280 140 V170 H0Z" fill="#9cc3df" />
      <path d="M58 104 H222 L196 138 H84 Z" fill="#09121f" />
      <rect x="138" y="22" width="5" height="82" fill="#09121f" />
      <path d="M143 26 L200 92 H143 Z" fill="#ffffff" stroke="#09121f" stroke-width="3" />
      <path d="M138 34 L92 92 H138 Z" fill="#ffffff" stroke="#09121f" stroke-width="3" />
      <circle cx="112" cy="120" r="5" fill="#d7e8f4" />
      <circle cx="140" cy="120" r="5" fill="#d7e8f4" />
      <circle cx="168" cy="120" r="5" fill="#d7e8f4" />
      <path d="M0 152 Q35 140 70 152 T140 152 T210 152 T280 152 V170 H0Z" fill="#6fa6cf" />
    </svg>
    <div class="cover__text">
      <h1 id="cover-title" ref="heading" class="t-display" tabindex="-1">{{ texts.title }}</h1>
      <p v-if="texts.subtitle" class="t-body">{{ texts.subtitle }}</p>
    </div>
    <button type="button" class="btn btn--cover" @click="$emit('start')">{{ texts.ctaButton }}</button>
  </section>
</template>
