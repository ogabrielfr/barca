<script setup>
import { computed, nextTick, ref } from "vue";
import TeamCrest from "./TeamCrest.vue";
import PlayerRow from "./PlayerRow.vue";
import { fillTemplate } from "../lib/data.js";

const props = defineProps({
  texts: { type: Object, required: true },
  team: { type: Object, required: true },
  positions: { type: Array, required: true },
  decisions: { type: Array, required: true },
  picks: { type: Object, required: true },
});
const emit = defineEmits(["decide", "fill-pending", "clear", "confirm", "back"]);

const heading = ref(null);
const confirmingClear = ref(false);
const showPendingNotice = ref(false);
const status = ref("");
defineExpose({ focus: () => heading.value?.focus() });

const groups = computed(() =>
  props.positions
    .map((pos) => ({ ...pos, players: props.team.players.filter((p) => p.posicao === pos.id) }))
    .filter((g) => g.players.length)
);

const counts = computed(() => {
  const c = Object.fromEntries(props.decisions.map((d) => [d.id, 0]));
  for (const p of props.team.players) {
    const v = props.picks[p.id];
    if (v in c) c[v]++;
  }
  return c;
});

const decided = computed(() => Object.values(counts.value).reduce((a, b) => a + b, 0));
const pending = computed(() => props.team.players.length - decided.value);
const firstPending = computed(() => props.team.players.find((p) => !props.picks[p.id]));

function decide(playerId, decisionId) {
  emit("decide", playerId, decisionId);
  showPendingNotice.value = false;
}

function confirm() {
  if (!decided.value) return;
  if (pending.value > 0 && !showPendingNotice.value) {
    showPendingNotice.value = true;
    return;
  }
  emit("confirm");
}

function fillPending() {
  const n = pending.value;
  emit("fill-pending");
  showPendingNotice.value = false;
  status.value = `${n} ${n === 1 ? "jogador marcado" : "jogadores marcados"} como "${props.decisions[0].label}".`;
}

async function goToPending() {
  showPendingNotice.value = false;
  const p = firstPending.value;
  if (!p) return;
  await nextTick();
  const el = document.getElementById(`player-${props.team.id}-${p.id}`);
  el?.scrollIntoView({ block: "center" });
  el?.querySelector("input")?.focus({ preventScroll: true });
}

function clearAll() {
  emit("clear");
  confirmingClear.value = false;
  showPendingNotice.value = false;
  status.value = "Escolhas apagadas.";
}

const subtitle = computed(() => fillTemplate(props.texts.squadSubtitle, { time: props.team.nome }));
</script>

<template>
  <section class="screen" aria-labelledby="squad-title">
    <button type="button" class="link-btn" @click="$emit('back')">
      <span aria-hidden="true">←</span> Trocar de time
    </button>

    <div class="squad-head">
      <TeamCrest :team="team" large />
      <div class="squad-head__text">
        <h1 id="squad-title" ref="heading" class="t-title" tabindex="-1">{{ team.nome }}</h1>
        <p v-if="subtitle" class="t-small t-muted">{{ subtitle }}</p>
      </div>
    </div>

    <div class="tally" aria-hidden="true">
      <div v-for="d in decisions" :key="d.id" class="tally__item" :style="{ background: d.cor }">
        <span class="tally__count">{{ counts[d.id] }}</span>
        <span class="tally__label">{{ d.label }}</span>
      </div>
    </div>
    <p class="progress" aria-live="polite">
      {{ decided }} de {{ team.players.length }} jogadores decididos
      <span class="sr-only">
        ({{ decisions.map((d) => `${d.label}: ${counts[d.id]}`).join(", ") }})
      </span>
    </p>

    <section v-for="g in groups" :key="g.id" class="pos-group" :aria-labelledby="`pos-${g.id}`">
      <h2 :id="`pos-${g.id}`" class="pos-group__title t-subtitle">
        {{ g.label }} <span class="t-small t-muted">{{ g.players.length }}</span>
      </h2>
      <ul>
        <PlayerRow
          v-for="p in g.players"
          :key="p.id"
          :player="p"
          :team="team"
          :decisions="decisions"
          :value="picks[p.id] || ''"
          @decide="decide"
        />
      </ul>
    </section>

    <div class="squad-footer">
      <div class="tally" aria-hidden="true">
        <div v-for="d in decisions" :key="d.id" class="tally__item" :style="{ background: d.cor }">
          <span class="tally__count">{{ counts[d.id] }}</span>
          <span class="tally__label">{{ d.label }}</span>
        </div>
      </div>

      <div v-if="showPendingNotice && pending > 0" class="notice" role="status">
        <p>
          <strong>{{ pending }} {{ pending === 1 ? "jogador está" : "jogadores estão" }} sem decisão</strong>
          e {{ pending === 1 ? "não aparece" : "não aparecem" }} na imagem.
        </p>
        <div class="actions">
          <button type="button" class="btn" @click="goToPending">Ver pendentes</button>
          <button type="button" class="btn" @click="fillPending">Os que faltam: {{ decisions[0].label }}</button>
          <button type="button" class="btn btn--primary" @click="$emit('confirm')">Seguir assim</button>
        </div>
      </div>

      <button
        type="button"
        class="btn btn--primary btn--block"
        :disabled="!decided"
        :aria-describedby="!decided ? 'confirm-hint' : undefined"
        @click="confirm"
      >
        {{ texts.confirmButton }}
      </button>
      <p v-if="!decided" id="confirm-hint" class="t-small t-muted">Decida o futuro de pelo menos um jogador.</p>

      <div v-if="decided">
        <button v-if="!confirmingClear" type="button" class="link-btn" @click="confirmingClear = true">
          Apagar todas as escolhas
        </button>
        <div v-else class="notice" role="group" aria-label="Confirmar exclusão das escolhas">
          <p>Apagar as {{ decided }} escolhas do {{ team.nome }}?</p>
          <div class="actions">
            <button type="button" class="btn" @click="confirmingClear = false">Cancelar</button>
            <button type="button" class="btn btn--primary" @click="clearAll">Apagar</button>
          </div>
        </div>
      </div>
      <p class="sr-only" aria-live="polite">{{ status }}</p>
    </div>
  </section>
</template>
