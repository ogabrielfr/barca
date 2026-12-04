<script setup>
defineProps({ decisions: { type: Array, required: true } });
</script>

<template>
  <div class="stripe" aria-hidden="true">
    <span v-for="d in decisions" :key="d.id" :style="{ background: d.cor }"></span>
  </div>
</template>
