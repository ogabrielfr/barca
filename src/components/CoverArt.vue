<script setup>
// Ilustração provisória da capa: cartões de jogador com o carimbo de cada decisão.
// Substituída pela imagem de assets.coverImage quando ela for definida no JSON.
const props = defineProps({ decisions: { type: Array, required: true } });

const layout = [
  { x: 92, y: 160, r: -12, stamp: -8 },
  { x: 191, y: 146, r: -4, stamp: 6 },
  { x: 289, y: 146, r: 4, stamp: -5 },
  { x: 388, y: 160, r: 12, stamp: 7 },
];
const cards = layout.map((l, i) => {
  const d = props.decisions[i];
  return { ...l, d, w: d.label.length * 10 + 26 };
});
</script>

<template>
  <svg class="cover-art" viewBox="0 0 480 300" font-family="UOLtext, Arial, sans-serif" aria-hidden="true">
    <defs>
      <clipPath id="cover-art-photo" clipPathUnits="userSpaceOnUse">
        <circle cx="0" cy="-40" r="30" />
      </clipPath>
    </defs>
    <g v-for="(c, i) in cards" :key="i" :transform="`translate(${c.x} ${c.y}) rotate(${c.r})`">
      <rect x="-62" y="-80" width="132" height="176" rx="12" fill="#000000" opacity="0.35" />
      <rect x="-66" y="-88" width="132" height="176" rx="12" fill="#ffffff" />
      <circle cx="0" cy="-40" r="30" fill="#e8e8e8" />
      <g clip-path="url(#cover-art-photo)">
        <circle cx="0" cy="-48" r="12" fill="#9aa1ab" />
        <ellipse cx="0" cy="-14" rx="24" ry="18" fill="#9aa1ab" />
      </g>
      <rect x="-40" y="2" width="80" height="10" rx="5" fill="#202020" />
      <rect x="-26" y="18" width="52" height="8" rx="4" fill="#cccccc" />
    </g>
    <!-- Carimbos por cima de todos os cartões -->
    <g v-for="(c, i) in cards" :key="`s${i}`" :transform="`translate(${c.x} ${c.y}) rotate(${c.r})`">
      <g :transform="`translate(0 56) rotate(${c.stamp})`">
        <rect :x="-c.w / 2" y="-17" :width="c.w" height="34" rx="6" :fill="c.d.cor" stroke="#ffffff" stroke-width="3" />
        <text
          x="0"
          y="1"
          fill="#ffffff"
          font-size="15"
          font-weight="700"
          text-anchor="middle"
          dominant-baseline="middle"
          letter-spacing="1"
        >
          {{ c.d.label.toUpperCase() }}
        </text>
      </g>
    </g>
  </svg>
</template>
