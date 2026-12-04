<script setup>
import { computed, ref } from "vue";
import TeamCrest from "./TeamCrest.vue";
import { textOn } from "../lib/data.js";

const props = defineProps({
  team: { type: Object, required: true },
  title: { type: String, required: true },
  subtitle: { type: String, default: "" },
  headingId: { type: String, required: true },
});

const heading = ref(null);
defineExpose({ focus: () => heading.value?.focus() });

const style = computed(() => ({
  background: props.team.cores.primaria,
  color: textOn(props.team.cores.primaria),
  borderBottomColor: props.team.cores.secundaria,
}));
</script>

<template>
  <div class="hero" :style="style">
    <TeamCrest :team="team" large />
    <div class="hero__text">
      <h1 :id="headingId" ref="heading" class="t-title" tabindex="-1">{{ title }}</h1>
      <p v-if="subtitle" class="hero__sub">{{ subtitle }}</p>
    </div>
  </div>
</template>
