<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { describeImage, renderShareImage } from "../lib/shareImage.js";
import { SHARE_NETWORKS, openSharePopup, publicUrl, saveBlob, shareHref } from "../lib/share.js";
import { fillTemplate, slugify } from "../lib/data.js";
import { syncHeight } from "../lib/host.js";
import TeamHero from "./TeamHero.vue";
import { hexToRgba } from "../lib/data.js";

const props = defineProps({
  texts: { type: Object, required: true },
  team: { type: Object, required: true },
  decisions: { type: Array, required: true },
  picks: { type: Object, required: true },
  logoUrl: { type: String, default: "" },
  shareUrl: { type: String, default: "" },
  slug: { type: String, required: true },
});
defineEmits(["edit", "other-team"]);

const hero = ref(null);
defineExpose({ focus: () => hero.value?.focus() });

const state = ref("loading"); // loading | ready | error
const blob = ref(null);
const imgUrl = ref("");
const busy = ref(false);
const status = ref({ text: "", error: false });

const title = computed(() => fillTemplate(props.texts.resultTitle, { time: props.team.nome }));
const alt = computed(() => `${title.value}. ${describeImage(props.team, props.decisions, props.picks)}`);
const filename = computed(() => `${props.slug}-${slugify(props.team.nome)}.png`);

const groups = computed(() =>
  props.decisions.map((d) => ({
    ...d,
    tint: hexToRgba(d.cor, 0.08),
    names: props.team.players.filter((p) => props.picks[p.id] === d.id).map((p) => p.nome),
  }))
);

const link = computed(() => publicUrl(props.shareUrl));
const networks = computed(() => SHARE_NETWORKS.filter((n) => !n.needsLink || link.value));

const shareText = computed(() => {
  const values = { time: props.team.nome };
  for (const g of groups.value) values[g.id] = g.names.length;
  return fillTemplate(props.texts.shareMessage, values);
});

async function generate() {
  state.value = "loading";
  try {
    const b = await renderShareImage({
      team: props.team,
      decisions: props.decisions,
      picks: props.picks,
      texts: props.texts,
      logoUrl: props.logoUrl,
    });
    blob.value = b;
    if (imgUrl.value) URL.revokeObjectURL(imgUrl.value);
    imgUrl.value = URL.createObjectURL(b);
    state.value = "ready";
  } catch (e) {
    state.value = "error";
  }
  syncHeight();
}

const MESSAGES = {
  saved: { text: "Imagem baixada. Agora é só postar!", error: false },
  declined: { text: "Download cancelado.", error: false },
  unavailable: {
    text: "Não foi possível baixar aqui. Toque e segure a imagem (ou clique com o botão direito) para salvar.",
    error: true,
  },
};

async function download() {
  if (!blob.value || busy.value) return;
  busy.value = true;
  try {
    status.value = MESSAGES[await saveBlob(blob.value, filename.value)];
  } catch (e) {
    status.value = MESSAGES.unavailable;
  } finally {
    setTimeout(() => (busy.value = false), 800);
  }
}

const hrefs = computed(() =>
  Object.fromEntries(networks.value.map((n) => [n.id, shareHref(n.id, shareText.value, link.value)]))
);

function share(event, network) {
  if (openSharePopup(hrefs.value[network])) {
    event.preventDefault();
    status.value = { text: "", error: false };
  }
}

onMounted(generate);
onBeforeUnmount(() => {
  if (imgUrl.value) URL.revokeObjectURL(imgUrl.value);
});
</script>

<template>
  <section aria-labelledby="result-title">
    <TeamHero ref="hero" heading-id="result-title" :team="team" :title="title" :subtitle="texts.resultSubtitle" />

    <div class="screen">
      <ul class="scoreboard" aria-label="Resumo das decisões">
        <li v-for="g in groups" :key="g.id" :style="{ '--c': g.cor }">
          <strong>{{ g.names.length }}</strong>
          <span>{{ g.label }}</span>
        </li>
      </ul>

      <div class="share-card">
        <div class="result-shot" :aria-busy="state === 'loading'">
          <img v-if="state === 'ready'" :src="imgUrl" :alt="alt" width="1080" height="1350" @load="syncHeight" />
          <p v-else-if="state === 'loading'" class="result-shot__state">Gerando sua imagem…</p>
          <div v-else class="result-shot__state">
            <div>
              <p class="status--error">Não conseguimos gerar a imagem.</p>
              <button type="button" class="btn" style="margin-top: 12px" @click="generate">Tentar novamente</button>
            </div>
          </div>
        </div>

        <div class="share-card__actions">
          <button
            type="button"
            class="btn btn--primary btn--block btn--lg"
            :disabled="state !== 'ready'"
            :aria-busy="busy ? 'true' : 'false'"
            @click="download"
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M8 2v8M4.5 6.5 8 10l3.5-3.5M3 13h10" fill="none" stroke="currentColor" stroke-width="2" />
            </svg>
            Baixar imagem
          </button>
          <p class="share-label">Compartilhe com a torcida</p>
          <div class="share-row" :style="{ gridTemplateColumns: `repeat(${networks.length}, minmax(0, 1fr))` }">
            <a
              v-for="n in networks"
              :key="n.id"
              class="btn"
              :href="hrefs[n.id]"
              target="_blank"
              rel="noopener noreferrer"
              @click="share($event, n.id)"
              >{{ n.label }}</a
            >
          </div>
          <p class="status" :class="{ 'status--error': status.error }" role="status">{{ status.text }}</p>
        </div>
      </div>

      <h2 class="section-title">Seu elenco em detalhes</h2>
      <div class="summary">
        <section v-for="g in groups" :key="g.id" class="summary__group" :style="{ '--c': g.cor, '--tint': g.tint }">
          <h3 class="summary__head">
            <span class="summary__label">{{ g.label }}</span>
            <span class="summary__count">{{ g.names.length }} {{ g.names.length === 1 ? "jogador" : "jogadores" }}</span>
          </h3>
          <ul v-if="g.names.length" class="pills">
            <li v-for="name in g.names" :key="name">{{ name }}</li>
          </ul>
          <p v-else class="summary__empty">Ninguém</p>
        </section>
      </div>

      <div class="result-nav">
        <button type="button" class="btn" @click="$emit('edit')">Editar escolhas</button>
        <button type="button" class="btn" @click="$emit('other-team')">Montar outro time</button>
      </div>
    </div>
  </section>
</template>
