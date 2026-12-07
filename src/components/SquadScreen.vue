<script setup>
import { computed, nextTick, ref } from "vue";
import TeamHero from "./TeamHero.vue";
import PlanSummary from "./PlanSummary.vue";
import PlayerRow from "./PlayerRow.vue";
import { fillTemplate } from "../lib/data.js";

const props = defineProps({
  texts: { type: Object, required: true },
  team: { type: Object, required: true },
  groups: { type: Array, required: true },
  decisions: { type: Array, required: true },
  picks: { type: Object, required: true },
});
const emit = defineEmits(["decide", "fill-pending", "clear", "confirm"]);

const hero = ref(null);
const confirmingClear = ref(false);
const showPendingNotice = ref(false);
const status = ref("");
defineExpose({ focus: () => hero.value?.focus() });

// Uma seção por posição e, no fim, "Voltam de empréstimo". Seções vazias não aparecem.
const sections = computed(() =>
  props.groups
    .map((group) => {
      const players = props.team.players.filter((p) => p.grupo === group.id);
      return { ...group, players, decided: players.filter((p) => props.picks[p.id]).length };
    })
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

const total = computed(() => props.team.players.length);
const decided = computed(() => Object.values(counts.value).reduce((a, b) => a + b, 0));
const pending = computed(() => total.value - decided.value);
const firstPending = computed(() => props.team.players.find((p) => !props.picks[p.id]));
const subtitle = computed(() => fillTemplate(props.texts.squadSubtitle, { time: props.team.nome }));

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

async function focusPlayer(p) {
  await nextTick();
  const el = document.getElementById(`player-${props.team.id}-${p.id}`);
  el?.scrollIntoView({ block: "center" });
  el?.querySelector("input")?.focus({ preventScroll: true });
}

function goToPending() {
  showPendingNotice.value = false;
  if (firstPending.value) focusPlayer(firstPending.value);
}

function goToGroup(id) {
  const el = document.getElementById(`pos-${id}`);
  el?.scrollIntoView({ block: "start" });
  el?.focus({ preventScroll: true });
}

function clearAll() {
  emit("clear");
  confirmingClear.value = false;
  showPendingNotice.value = false;
  status.value = "Escolhas apagadas.";
}
</script>

<template>
  <section aria-labelledby="squad-title">
    <TeamHero ref="hero" heading-id="squad-title" :team="team" :title="team.nome" :subtitle="subtitle" />

    <div class="screen">
      <PlanSummary :decisions="decisions" :counts="counts" :total="total" />

      <nav class="pos-nav" aria-label="Ir para a seção do elenco">
        <button v-for="g in sections" :key="g.id" type="button" class="pos-nav__chip" @click="goToGroup(g.id)">
          {{ g.label }}
          <span :class="{ 'is-done': g.decided === g.players.length }">{{ g.decided }}/{{ g.players.length }}</span>
        </button>
      </nav>

      <section v-for="g in sections" :key="g.id" class="pos-group" :aria-labelledby="`pos-${g.id}`">
        <h2 :id="`pos-${g.id}`" class="pos-group__title" tabindex="-1">
          {{ g.label }}
          <span>{{ g.decided }} de {{ g.players.length }}</span>
        </h2>
        <ul class="player-list">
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
        <PlanSummary :decisions="decisions" :counts="counts" :total="total" title="Resumo" />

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
          class="btn btn--primary btn--block btn--lg"
          :disabled="!decided"
          :aria-describedby="!decided ? 'confirm-hint' : undefined"
          @click="confirm"
        >
          {{ texts.confirmButton }}
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2" /></svg>
        </button>
        <p v-if="!decided" id="confirm-hint" class="t-small t-muted">Decida o futuro de pelo menos um jogador.</p>

        <div v-if="decided" class="squad-footer__clear">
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
    </div>
  </section>
</template>
