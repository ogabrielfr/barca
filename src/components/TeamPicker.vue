<script setup>
import { ref } from "vue";
import TeamCrest from "./TeamCrest.vue";

defineProps({
  texts: { type: Object, required: true },
  teams: { type: Array, required: true },
  progress: { type: Object, required: true },
});
defineEmits(["pick"]);

const heading = ref(null);
defineExpose({ focus: () => heading.value?.focus() });
</script>

<template>
  <section class="screen" aria-labelledby="teams-title">
    <div class="screen__head">
      <h1 id="teams-title" ref="heading" class="t-title" tabindex="-1">{{ texts.chooseTeamTitle }}</h1>
      <p v-if="texts.chooseTeamSubtitle" class="t-body t-muted">{{ texts.chooseTeamSubtitle }}</p>
    </div>
    <ul class="team-grid">
      <li v-for="team in teams" :key="team.id">
        <button type="button" class="team-card" @click="$emit('pick', team.id)">
          <TeamCrest :team="team" />
          <span>{{ team.nome }}</span>
          <span v-if="progress[team.id]" class="team-card__progress">
            {{ progress[team.id] }}/{{ team.players.length }} decididos
          </span>
        </button>
      </li>
    </ul>
  </section>
</template>
