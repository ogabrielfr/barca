<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { describeImage, renderShareImage } from "../lib/shareImage.js";
import { SHARE_NETWORKS, downloadBlob, openShare, publicUrl } from "../lib/share.js";
import { fillTemplate, slugify } from "../lib/data.js";
import { syncHeight } from "../lib/host.js";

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

const heading = ref(null);
defineExpose({ focus: () => heading.value?.focus() });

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

function download() {
  if (!blob.value || busy.value) return;
  busy.value = true;
  try {
    downloadBlob(blob.value, filename.value);
    status.value = { text: "Imagem baixada. Agora é só postar!", error: false };
  } catch (e) {
    status.value = { text: "Não foi possível baixar a imagem. Tente novamente.", error: true };
  } finally {
    setTimeout(() => (busy.value = false), 800);
  }
}

function share(network) {
  const ok = openShare(network, shareText.value, link.value);
  status.value = ok
    ? { text: "", error: false }
    : { text: "O navegador bloqueou a janela de compartilhamento. Libere pop-ups e tente de novo.", error: true };
}

onMounted(generate);
onBeforeUnmount(() => {
  if (imgUrl.value) URL.revokeObjectURL(imgUrl.value);
});
</script>

<template>
  <section class="screen" aria-labelledby="result-title">
    <div class="screen__head">
      <h1 id="result-title" ref="heading" class="t-title" tabindex="-1">{{ title }}</h1>
      <p class="t-body t-muted">Baixe a imagem e mostre para a torcida como você reestruturaria o elenco.</p>
    </div>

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

    <button
      type="button"
      class="btn btn--primary btn--block"
      :disabled="state !== 'ready'"
      :aria-busy="busy ? 'true' : 'false'"
      @click="download"
    >
      Baixar imagem
    </button>

    <p class="share-label t-small"><strong>Compartilhe nas redes</strong></p>
    <div class="share-row" :style="{ gridTemplateColumns: `repeat(${networks.length}, minmax(0, 1fr))` }">
      <button v-for="n in networks" :key="n.id" type="button" class="btn" @click="share(n.id)">{{ n.label }}</button>
    </div>
    <p class="status" :class="{ 'status--error': status.error }" role="status">{{ status.text }}</p>

    <div class="summary">
      <section v-for="g in groups" :key="g.id" class="summary__group">
        <h2>
          <span class="summary__dot" :style="{ background: g.cor }" aria-hidden="true"></span>
          {{ g.label }} ({{ g.names.length }})
        </h2>
        <p class="summary__names">{{ g.names.length ? g.names.join(", ") : "Ninguém" }}</p>
      </section>
    </div>

    <div class="result-nav">
      <button type="button" class="btn" @click="$emit('edit')">Editar escolhas</button>
      <button type="button" class="btn" @click="$emit('other-team')">Montar outro time</button>
    </div>
  </section>
</template>
