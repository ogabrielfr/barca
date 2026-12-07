<script setup>
import { computed, ref, watch } from "vue";
import { canDecide, hexToRgba, initials, textOn } from "../lib/data.js";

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

const chosen = computed(() => props.decisions.find((d) => d.id === props.value));
const accent = computed(() =>
  chosen.value ? { "--accent": chosen.value.cor, "--tint": hexToRgba(chosen.value.cor, 0.07) } : {}
);
</script>

<template>
  <li class="player" :class="{ 'is-decided': chosen, 'player--stacked': player.emprestadoA || player.posicaoLabel }" :style="accent" :id="`player-${team.id}-${player.id}`">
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
        <p class="player__name">{{ player.nome }}</p>
        <p class="player__meta">
          <span v-if="player.idade" class="player__age">{{ player.idade }} anos</span>
          <span v-if="player.posicaoLabel" class="player__pos">{{ player.posicaoLabel }}</span>
          <span v-if="player.emprestadoA">Em 2026: {{ player.emprestadoA }}</span>
          <span v-if="player.obs">{{ player.obs }}</span>
        </p>
      </div>
    </div>
    <fieldset class="segmented">
      <legend class="sr-only">
        Futuro de {{ player.nome }} em 2027<template v-if="player.emprestado"
          >. Jogador emprestado: só pode ficar ou ser dispensado, o que o devolve ao clube dono</template
        >
      </legend>
      <label
        v-for="d in decisions"
        :key="d.id"
        class="segmented__opt"
        :class="{ 'is-blocked': !canDecide(player, d.id) }"
        :style="{ '--c': d.cor }"
      >
        <input
          type="radio"
          :name="`${team.id}-${player.id}`"
          :value="d.id"
          :checked="value === d.id"
          :disabled="!canDecide(player, d.id)"
          @change="emit('decide', player.id, d.id)"
        />
        <span>{{ d.label }}</span>
      </label>
    </fieldset>
  </li>
</template>
