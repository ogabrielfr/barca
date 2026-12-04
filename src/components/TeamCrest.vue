<script setup>
import { ref, watch } from "vue";
import { textOn } from "../lib/data.js";

const props = defineProps({
  team: { type: Object, required: true },
  large: { type: Boolean, default: false },
});

const failed = ref(false);
watch(
  () => props.team.escudo,
  () => (failed.value = false)
);
</script>

<template>
  <span
    v-if="team.escudo && !failed"
    class="crest crest--img"
    :class="{ 'crest--lg': large }"
    aria-hidden="true"
  >
    <img :src="team.escudo" alt="" loading="lazy" @error="failed = true" />
  </span>
  <span
    v-else
    class="crest"
    :class="{ 'crest--lg': large }"
    :style="{ background: team.cores.primaria, color: textOn(team.cores.primaria), boxShadow: `inset 0 0 0 3px ${team.cores.secundaria}` }"
    aria-hidden="true"
    >{{ team.sigla }}</span
  >
</template>
