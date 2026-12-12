<script setup lang="ts">
/**
 * Маркер построенного дома или кластера. Один компонент для обоих
 * провайдеров: в схеме он рендерится шаблоном, в Яндекс Картах —
 * через render() в DOM-элемент YMapMarker (см. CompletedHousesMap).
 * Точка привязки — центр маркера (translate -50% -50%).
 */
import { computed } from 'vue'
import type { MarkerPreview } from '~/composables/completed-houses/map/types'
import ProjectPicture from '~/components/projects/ProjectPicture.vue'

export type MarkerAppearance = 'index' | 'pin' | 'glow' | 'home' | 'atlas'

const props = withDefaults(
  defineProps<{
    kind?: 'house' | 'cluster'
    label: string
    title: string
    active?: boolean
    visitAvailable?: boolean
    appearance?: MarkerAppearance
    tone?: 'light' | 'dark'
    /** Превью при наведении/фокусе (только устройства с hover). */
    preview?: MarkerPreview
  }>(),
  { kind: 'house', active: false, visitAvailable: false, appearance: 'pin', tone: 'light' },
)
const emit = defineEmits<{ select: [] }>()

const aria = () =>
  props.kind === 'cluster'
    ? `${props.title}. ${props.label} — приблизить`
    : `${props.title}${props.visitAvailable ? ', можно посетить' : ''}`
/** Порядковый номер → задержка появления (последовательная «прорисовка» маркеров). */
const order = computed(() => {
  const n = Number.parseInt(props.label, 10)
  return props.kind === 'house' && Number.isFinite(n) ? Math.min(n, 20) : 0
})
</script>

<template>
  <button
    type="button"
    class="chm"
    :class="[`chm--${appearance}`, `chm--${tone}`, `chm--${kind}`, { 'is-active': active, 'is-visit': visitAvailable }]"
    :aria-label="aria()"
    :aria-pressed="kind === 'house' ? active : undefined"
    :title="kind === 'house' && !preview ? title : undefined"
    :style="order ? { '--chm-n': order } : undefined"
    @click.stop="emit('select')"
  >
    <!-- home — силуэт дома; точка привязки — середина основания -->
    <span v-if="appearance === 'home' && kind === 'house'" class="chm__house" aria-hidden="true">
      <span class="chm__pulse" />
      <svg viewBox="0 0 32 32">
        <path class="chm__house-shape" d="M16 3 29 13.5V29H3V13.5Z" />
        <path class="chm__house-door" d="M13 29v-7.5h6V29" />
      </svg>
    </span>
    <span v-else class="chm__body" aria-hidden="true">{{ label }}</span>

    <span v-if="preview && kind === 'house'" class="chm__preview" aria-hidden="true">
      <ProjectPicture
        v-if="preview.image"
        class="chm__preview-pic"
        :image="preview.image"
        sizes="200px"
        :fit="preview.image.cutout ? 'contain' : 'cover'"
        decorative
      />
      <span class="chm__preview-title">{{ preview.title }}</span>
      <span class="chm__preview-meta">{{ preview.meta }}</span>
    </span>
  </button>
</template>

<style scoped>
.chm {
  --c-fg: #f5f3ee;
  --c-bg: #242824;
  --c-accent: #68725b;
  --c-ring: rgb(36 40 36 / 0.18);

  position: relative;
  display: grid;
  place-items: center;
  min-inline-size: 44px;
  min-block-size: 44px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--c-fg);
  font-family: 'Manrope Variable', 'Manrope', var(--doma-font-sans);
  cursor: pointer;
  translate: -50% -50%;
  -webkit-tap-highlight-color: transparent;
}

.chm--dark {
  --c-fg: #1d221b;
  --c-bg: #f5f3ee;
  --c-accent: #c9a77c;
  --c-ring: rgb(245 243 238 / 0.25);
}

.chm__body {
  display: grid;
  place-items: center;
  min-inline-size: 1.75rem;
  block-size: 1.75rem;
  padding-inline: 0.4rem;
  background: var(--c-bg);
  color: var(--c-fg);
  font-size: 0.75rem;
  font-weight: 700;
  line-height: 1;
  letter-spacing: -0.01em;
  box-shadow: 0 0 0 4px var(--c-ring);
  transition:
    transform 0.25s cubic-bezier(0.2, 0.8, 0.2, 1),
    background-color 0.25s ease,
    box-shadow 0.25s ease;
}

/* появление (в т. ч. после смены фильтра) */
.chm {
  animation: chm-in 0.4s cubic-bezier(0.2, 0.8, 0.2, 1) both;
  animation-delay: calc(var(--chm-n, 0) * 60ms);
}

@keyframes chm-in {
  from { opacity: 0; scale: 0.6; }
}

/* превью при наведении */
.chm__preview {
  position: absolute;
  inset-block-end: calc(100% + 6px);
  inset-inline-start: 50%;
  z-index: 5;
  display: grid;
  gap: 0.2rem;
  inline-size: 12.5rem;
  padding: 0.4rem 0.4rem 0.6rem;
  border-radius: 10px;
  background: #fbfaf7;
  color: #242824;
  text-align: start;
  box-shadow: 0 10px 30px rgb(36 40 36 / 0.18);
  opacity: 0;
  pointer-events: none;
  transform: translate(-50%, 6px);
  transition: opacity 0.2s ease, transform 0.25s ease;
}

.chm__preview-pic {
  aspect-ratio: 16 / 10;
  margin-block-end: 0.3rem;
  overflow: hidden;
  border-radius: 6px;
  background: #ece9e1;
}

.chm__preview-title {
  padding-inline: 0.3rem;
  font-size: 0.8125rem;
  font-weight: 700;
  line-height: 1.2;
}

.chm__preview-meta {
  padding-inline: 0.3rem;
  color: rgb(36 40 36 / 0.6);
  font-size: 0.75rem;
  font-weight: 500;
}

@media (hover: hover) {
  .chm:hover .chm__preview,
  .chm:focus-visible .chm__preview {
    opacity: 1;
    transform: translate(-50%, 0);
  }

  .chm:hover,
  .chm:focus-visible {
    z-index: 10;
  }
}

/* index — квадратная марка с номером (технические варианты) */
.chm--index .chm__body {
  border-radius: 2px;
  font-family: 'JetBrains Mono Variable', 'JetBrains Mono', var(--doma-font-mono);
  font-weight: 600;
}

/* pin — круглая метка */
.chm--pin .chm__body {
  border-radius: 999px;
}

.chm--pin.chm--house .chm__body {
  min-inline-size: 1.1rem;
  block-size: 1.1rem;
  padding: 0;
  font-size: 0;
  border: 3px solid var(--c-fg);
  box-shadow: 0 0 0 1px var(--c-bg), 0 2px 8px rgb(0 0 0 / 0.18);
}

.chm--pin.chm--light.chm--house .chm__body {
  --c-fg: #f5f3ee;
  background: #6e5a3f;
}

/* glow — светлая точка на тёмной карте */
.chm--glow .chm__body {
  border-radius: 999px;
}

.chm--glow.chm--house .chm__body {
  min-inline-size: 0.9rem;
  block-size: 0.9rem;
  padding: 0;
  font-size: 0;
  box-shadow: 0 0 0 6px var(--c-ring);
}

/* home — минималистичный дом: оливковый, активный — графитовый */
.chm--home.chm--house {
  translate: -50% -82%;
}

.chm__house {
  position: relative;
  display: grid;
  place-items: center;
  inline-size: 2rem;
  block-size: 2rem;
  transition: transform 0.35s cubic-bezier(0.2, 0.8, 0.2, 1);
  transform-origin: 50% 100%;
}

.chm__house svg {
  position: relative;
  inline-size: 100%;
  block-size: 100%;
  overflow: visible;
  filter: drop-shadow(0 2px 3px rgb(36 40 36 / 0.25));
}

.chm__house-shape {
  fill: #68725b;
  stroke: #f5f3ee;
  stroke-width: 2;
  stroke-linejoin: round;
  transition: fill 0.3s ease;
}

.chm__house-door {
  fill: none;
  stroke: #f5f3ee;
  stroke-width: 1.6;
}

.chm__pulse {
  position: absolute;
  inset-block-end: -3px;
  inset-inline-start: 50%;
  inline-size: 2.4rem;
  block-size: 0.7rem;
  border-radius: 50%;
  background: rgb(36 40 36 / 0.22);
  translate: -50% 0;
  opacity: 0;
}

.chm.is-active .chm__house {
  transform: scale(1.3);
}

.chm.is-active .chm__house-shape {
  fill: #242824;
}

.chm.is-active .chm__pulse {
  animation: chm-pulse 2.4s ease-in-out infinite;
}

@keyframes chm-pulse {
  0%, 100% { opacity: 0.25; transform: scale(0.7); }
  50% { opacity: 0.6; transform: scale(1.15); }
}

@media (hover: hover) {
  .chm--home.chm--house:hover .chm__house {
    transform: scale(1.15) translateY(-2px);
  }

  .chm--home.chm--house.is-active:hover .chm__house {
    transform: scale(1.3);
  }
}

.chm--home:focus-visible .chm__house {
  outline: 2px solid #68725b;
  outline-offset: 4px;
  border-radius: 4px;
}

/* кластер дома-маркеров: оливковый круг с числом */
.chm--home.chm--cluster .chm__body {
  background: #68725b;
  color: #f5f3ee;
  box-shadow: 0 0 0 5px rgb(104 114 91 / 0.22);
}

.chm--home.chm--cluster.is-active .chm__body {
  background: #242824;
  box-shadow: 0 0 0 5px rgb(36 40 36 / 0.18);
}

/* кластер — круг с числом */
.chm--cluster .chm__body {
  min-inline-size: 2.25rem;
  block-size: 2.25rem;
  border-radius: 999px;
  font-size: 0.8125rem;
  box-shadow: 0 0 0 6px var(--c-ring);
}

.chm--index.chm--cluster .chm__body {
  border-radius: 2px;
}

/* atlas — тонкий круг с моноширинным номером; активный — графитовый */
.chm--atlas .chm__body {
  min-inline-size: 1.9rem;
  block-size: 1.9rem;
  padding-inline: 0.3rem;
  border: 1px solid #242824;
  border-radius: 999px;
  background: #f5f3ee;
  color: #242824;
  font-family: 'JetBrains Mono Variable', 'JetBrains Mono', var(--doma-font-mono);
  font-size: 0.6875rem;
  font-weight: 600;
  box-shadow: 0 0 0 3px rgb(245 243 238 / 0.7);
}

.chm--atlas.chm--cluster .chm__body {
  min-inline-size: 2.4rem;
  block-size: 2.4rem;
  border-style: dashed;
  background: rgb(245 243 238 / 0.92);
  box-shadow: none;
}

.chm--atlas.is-visit.chm--house .chm__body::after {
  content: '';
  position: absolute;
  inset-block-start: -2px;
  inset-inline-end: -2px;
  inline-size: 0.45rem;
  block-size: 0.45rem;
  border: 1.5px solid #f5f3ee;
  border-radius: 50%;
  background: #68725b;
}

.chm--atlas .chm__body {
  position: relative;
}

.chm.chm--atlas.is-active .chm__body {
  border-color: #242824;
  background: #242824;
  color: #f5f3ee;
  box-shadow: 0 0 0 4px rgb(104 114 91 / 0.45);
}

/* можно посетить — акцентная обводка */
.chm.is-visit.chm--house:not(.chm--pin, .chm--atlas) .chm__body {
  box-shadow: 0 0 0 2px var(--c-accent), 0 0 0 5px var(--c-ring);
}

/* активный */
.chm.is-active .chm__body {
  background: var(--c-accent);
  color: #f5f3ee;
  transform: scale(1.25);
}

.chm--dark.is-active .chm__body {
  color: #1d221b;
}

.chm--glow.is-active .chm__body {
  box-shadow: 0 0 0 8px rgb(201 167 124 / 0.3);
}

@media (hover: hover) {
  .chm:hover .chm__body {
    transform: scale(1.15);
  }

  .chm.is-active:hover .chm__body {
    transform: scale(1.25);
  }
}

.chm:focus-visible {
  outline: none;
}

.chm:focus-visible .chm__body {
  outline: 2px solid var(--c-accent);
  outline-offset: 4px;
}

@media (prefers-reduced-motion: reduce) {
  .chm__body,
  .chm__house,
  .chm__house-shape {
    transition: none;
  }

  .chm,
  .chm__preview {
    animation: none;
    transition: none;
  }

  .chm.is-active .chm__pulse {
    animation: none;
    opacity: 0.35;
  }
}
</style>
