<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref } from "vue";
import CoverScreen from "./components/CoverScreen.vue";
import TeamPicker from "./components/TeamPicker.vue";
import SquadScreen from "./components/SquadScreen.vue";
import ResultScreen from "./components/ResultScreen.vue";
import { createStore } from "./lib/storage.js";
import { watchHeight } from "./lib/host.js";
import { trackStart } from "./lib/metrics.js";

const props = defineProps({ data: { type: Object, required: true } });
const data = props.data;

const teamById = Object.fromEntries(data.teams.map((t) => [t.id, t]));
const decisionIds = new Set(data.decisions.map((d) => d.id));

const store = createStore(data.slug, data.version, (teamId, playerId, decision) => {
  const team = teamById[teamId];
  return !!team && decisionIds.has(decision) && team.players.some((p) => p.id === playerId);
});
const picks = reactive(store.load());

const screen = ref("cover"); // cover | teams | squad | result
const teamId = ref(null);
const team = computed(() => (teamId.value ? teamById[teamId.value] : null));
const teamPicks = computed(() => (teamId.value ? picks[teamId.value] || {} : {}));
const progress = computed(() =>
  Object.fromEntries(Object.entries(picks).map(([id, p]) => [id, Object.keys(p).length]).filter(([, n]) => n))
);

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
  <div ref="root" class="barca">
    <p v-if="!data.teams.length" class="screen" role="alert">
      Não foi possível carregar os elencos. Recarregue a página para tentar de novo.
    </p>
    <CoverScreen
      v-else-if="screen === 'cover'"
      ref="current"
      :texts="data.texts"
      :cover-image="data.assets.coverImage"
      @start="start"
    />
    <TeamPicker
      v-else-if="screen === 'teams'"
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
      :positions="data.positions"
      :decisions="data.decisions"
      :picks="teamPicks"
      @decide="decide"
      @fill-pending="fillPending"
      @clear="clearTeam"
      @confirm="go('result')"
      @back="go('teams')"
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
  </div>
</template>
