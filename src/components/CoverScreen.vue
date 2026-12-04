<script setup>
import { ref } from "vue";
import CoverArt from "./CoverArt.vue";
import ColorStripe from "./ColorStripe.vue";

defineProps({
  texts: { type: Object, required: true },
  coverImage: { type: String, default: "" },
  decisions: { type: Array, required: true },
});
defineEmits(["start"]);

const heading = ref(null);
const imgFailed = ref(false);
defineExpose({ focus: () => heading.value?.focus() });
</script>

<template>
  <section class="cover" aria-labelledby="cover-title">
    <ColorStripe :decisions="decisions" />
    <svg class="cover__pitch" viewBox="0 0 600 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <circle cx="300" cy="600" r="150" />
      <circle cx="300" cy="600" r="4" />
      <line x1="0" y1="600" x2="600" y2="600" />
    </svg>
    <div class="cover__inner">
      <!-- Espaço da imagem de capa: 1200 × 750 px (16:10), definida em assets.coverImage -->
      <div class="cover__media">
        <img v-if="coverImage && !imgFailed" :src="coverImage" alt="" @error="imgFailed = true" />
        <CoverArt v-else :decisions="decisions" />
      </div>
      <div class="cover__text">
        <p v-if="texts.coverTag" class="cover__tag">{{ texts.coverTag }}</p>
        <h1 id="cover-title" ref="heading" class="t-display" tabindex="-1">{{ texts.title }}</h1>
        <p v-if="texts.subtitle" class="cover__sub">{{ texts.subtitle }}</p>
      </div>
      <ul class="cover__legend" aria-label="Suas opções para cada jogador">
        <li v-for="d in decisions" :key="d.id" :style="{ background: d.cor }">{{ d.label }}</li>
      </ul>
      <button type="button" class="btn btn--cover" @click="$emit('start')">{{ texts.ctaButton }}</button>
    </div>
  </section>
</template>
