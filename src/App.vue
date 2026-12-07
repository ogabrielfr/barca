<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref } from "vue";
import CoverScreen from "./components/CoverScreen.vue";
import TeamPicker from "./components/TeamPicker.vue";
import SquadScreen from "./components/SquadScreen.vue";
import ResultScreen from "./components/ResultScreen.vue";
import TopBar from "./components/TopBar.vue";
import { createStore } from "./lib/storage.js";
import { watchHeight } from "./lib/host.js";
import { trackStart } from "./lib/metrics.js";
import { canDecide } from "./lib/data.js";

const props = defineProps({ data: { type: Object, required: true } });
const data = props.data;

const teamById = Object.fromEntries(data.teams.map((t) => [t.id, t]));
const decisionIds = new Set(data.decisions.map((d) => d.id));

// Descarta escolhas salvas que não valem mais (ex.: "Vende" para quem está emprestado ao time).
const store = createStore(data.slug, data.version, (teamId, playerId, decision) => {
  const player = teamById[teamId]?.players.find((p) => p.id === playerId);
  return !!player && decisionIds.has(decision) && canDecide(player, decision);
});
const picks = reactive(store.load());

const screen = ref("cover"); // cover | teams | squad | result
const teamId = ref(null);
const team = computed(() => (teamId.value ? teamById[teamId.value] : null));
const teamPicks = computed(() => (teamId.value ? picks[teamId.value] || {} : {}));
const progress = computed(() =>
  Object.fromEntries(Object.entries(picks).map(([id, p]) => [id, Object.keys(p).length]).filter(([, n]) => n))
);

const STEPS = { teams: 1, squad: 2, result: 3 };
const back = computed(() => {
  if (screen.value === "squad") return { label: "Times", to: "teams" };
  if (screen.value === "result") return { label: "Editar", to: "squad" };
  return null;
});

const root = ref(null);
const current = ref(null);
let stopWatch = () => {};

async function go(next) {
  screen.value = next;
  await nextTick();
  current.value?.focus();
}

function persist() {
  store.save(JSON.parse(JSON.stringify(picks)));
}

function start() {
  trackStart(data.slug, data.version);
  go("teams");
}

function pickTeam(id) {
  teamId.value = id;
  go("squad");
}

function decide(playerId, decisionId) {
  const player = team.value?.players.find((p) => p.id === playerId);
  if (!player || !canDecide(player, decisionId)) return;
  (picks[teamId.value] ||= {})[playerId] = decisionId;
  persist();
}

function fillPending() {
  const t = team.value;
  const target = (picks[t.id] ||= {});
  for (const p of t.players) if (!target[p.id]) target[p.id] = data.decisions[0].id;
  persist();
}

function clearTeam() {
  delete picks[teamId.value];
  persist();
}

onMounted(() => {
  stopWatch = watchHeight(root.value);
});
onBeforeUnmount(() => stopWatch());
</script>

<template>
  <div ref="root" class="game">
    <p v-if="!data.teams.length" class="screen" role="alert">
      Não foi possível carregar os elencos. Recarregue a página para tentar de novo.
    </p>
    <CoverScreen
      v-else-if="screen === 'cover'"
      ref="current"
      :texts="data.texts"
      :cover-image="data.assets.coverImage"
      :decisions="data.decisions"
      @start="start"
    />
    <template v-else>
      <TopBar
        :product="data.texts.title"
        :step="STEPS[screen]"
        :back-label="back ? back.label : ''"
        :decisions="data.decisions"
        @back="back && go(back.to)"
      />
      <TeamPicker
        v-if="screen === 'teams'"
        ref="current"
        :texts="data.texts"
        :teams="data.teams"
        :progress="progress"
        @pick="pickTeam"
      />
      <SquadScreen
        v-else-if="screen === 'squad' && team"
        ref="current"
        :key="team.id"
        :texts="data.texts"
        :team="team"
        :groups="data.groups"
        :decisions="data.decisions"
        :picks="teamPicks"
        @decide="decide"
        @fill-pending="fillPending"
        @clear="clearTeam"
        @confirm="go('result')"
      />
      <ResultScreen
        v-else-if="screen === 'result' && team"
        ref="current"
        :key="`r-${team.id}`"
        :texts="data.texts"
        :team="team"
        :decisions="data.decisions"
        :picks="teamPicks"
        :logo-url="data.assets.uolLogo"
        :share-url="data.shareUrl"
        :slug="data.slug"
        @edit="go('squad')"
        @other-team="go('teams')"
      />
    </template>
  </div>
</template>
