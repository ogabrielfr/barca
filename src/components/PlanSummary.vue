<script setup>
import { computed } from "vue";

const props = defineProps({
  decisions: { type: Array, required: true },
  counts: { type: Object, required: true },
  total: { type: Number, required: true },
  title: { type: String, default: "Seu planejamento" },
});

const decided = computed(() => props.decisions.reduce((n, d) => n + (props.counts[d.id] || 0), 0));
const label = computed(
  () =>
    `${decided.value} de ${props.total} jogadores decididos: ` +
    props.decisions.map((d) => `${d.label} ${props.counts[d.id] || 0}`).join(", ")
);
</script>

<template>
  <div class="plan">
    <div class="plan__head">
      <p class="plan__title">{{ title }}</p>
      <p class="plan__count">
        <strong>{{ decided }}</strong> de {{ total }} decididos
      </p>
    </div>
    <div class="plan__bar" role="img" :aria-label="label">
      <span
        v-for="d in decisions"
        :key="d.id"
        :style="{ width: `${((counts[d.id] || 0) / total) * 100}%`, background: d.cor }"
      ></span>
    </div>
    <ul class="plan__legend" aria-hidden="true">
      <li v-for="d in decisions" :key="d.id">
        <strong>{{ counts[d.id] || 0 }}</strong>
        <span><i :style="{ background: d.cor }"></i>{{ d.label }}</span>
      </li>
    </ul>
  </div>
</template>
