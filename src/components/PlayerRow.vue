<script setup>
import { ref, watch } from "vue";
import { initials, textOn } from "../lib/data.js";

const props = defineProps({
  player: { type: Object, required: true },
  team: { type: Object, required: true },
  decisions: { type: Array, required: true },
  value: { type: String, default: "" },
});
const emit = defineEmits(["decide"]);

const photoFailed = ref(false);
watch(
  () => props.player.foto,
  () => (photoFailed.value = false)
);

function meta(p) {
  const parts = [];
  if (p.idade) parts.push(`${p.idade} anos`);
  if (p.obs) parts.push(p.obs);
  return parts.join(" · ");
}
</script>

<template>
  <li class="player" :id="`player-${team.id}-${player.id}`">
    <div class="player__info">
      <img
        v-if="player.foto && !photoFailed"
        class="player__photo"
        :src="player.foto"
        alt=""
        width="56"
        height="56"
        loading="lazy"
        @error="photoFailed = true"
      />
      <span
        v-else
        class="player__photo player__initials"
        :style="{ background: team.cores.primaria, color: textOn(team.cores.primaria) }"
        aria-hidden="true"
        >{{ initials(player.nome) }}</span
      >
      <div class="player__text">
        <p class="player__name" :id="`name-${team.id}-${player.id}`">{{ player.nome }}</p>
        <p v-if="meta(player)" class="player__meta">{{ meta(player) }}</p>
      </div>
    </div>
    <fieldset class="choices">
      <legend class="sr-only">Futuro de {{ player.nome }} em 2027</legend>
      <label v-for="d in decisions" :key="d.id" class="choice" :style="{ '--c': d.cor }">
        <input
          type="radio"
          :name="`${team.id}-${player.id}`"
          :value="d.id"
          :checked="value === d.id"
          @change="emit('decide', player.id, d.id)"
        />
        <span>
          <svg class="choice__check" viewBox="0 0 12 12" aria-hidden="true">
            <path d="M1.5 6.5 4.5 9.5 10.5 2.5" fill="none" stroke="currentColor" stroke-width="2" />
          </svg>
          {{ d.label }}
        </span>
      </label>
    </fieldset>
  </li>
</template>
