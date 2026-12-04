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
      <p v-if="texts.chooseTeamSubtitle" class="t-small t-muted">{{ texts.chooseTeamSubtitle }}</p>
    </div>
    <ul class="team-grid">
      <li v-for="team in teams" :key="team.id">
        <button
          type="button"
          class="team-card"
          :class="{ 'is-started': progress[team.id] }"
          :style="{ '--team': team.cores.primaria }"
          @click="$emit('pick', team.id)"
        >
          <TeamCrest :team="team" />
          <span class="team-card__name">{{ team.nome }}</span>
          <template v-if="progress[team.id]">
            <span class="team-card__meter" aria-hidden="true">
              <span :style="{ width: `${(progress[team.id] / team.players.length) * 100}%` }"></span>
            </span>
            <span class="team-card__status">
              {{ progress[team.id] === team.players.length ? "Completo" : `${progress[team.id]}/${team.players.length}` }}
            </span>
          </template>
          <span v-else class="team-card__status">{{ team.players.length }} jogadores</span>
        </button>
      </li>
    </ul>
  </section>
</template>
