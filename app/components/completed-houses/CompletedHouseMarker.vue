<script setup lang="ts">
/**
 * Маркер построенного дома или кластера. Один компонент для обоих
 * провайдеров: в схеме он рендерится шаблоном, в Яндекс Картах —
 * через render() в DOM-элемент YMapMarker (см. CompletedHousesMap).
 * Точка привязки — центр маркера (translate -50% -50%).
 */
export type MarkerAppearance = 'index' | 'pin' | 'glow'

const props = withDefaults(
  defineProps<{
    kind?: 'house' | 'cluster'
    label: string
    title: string
    active?: boolean
    visitAvailable?: boolean
    appearance?: MarkerAppearance
    tone?: 'light' | 'dark'
  }>(),
  { kind: 'house', active: false, visitAvailable: false, appearance: 'pin', tone: 'light' },
)
const emit = defineEmits<{ select: [] }>()

const aria = () =>
  props.kind === 'cluster'
    ? `${props.title}. ${props.label} — приблизить`
    : `${props.title}${props.visitAvailable ? ', можно посетить' : ''}`
</script>

<template>
  <button
    type="button"
    class="chm"
    :class="[`chm--${appearance}`, `chm--${tone}`, `chm--${kind}`, { 'is-active': active, 'is-visit': visitAvailable }]"
    :aria-label="aria()"
    :aria-pressed="kind === 'house' ? active : undefined"
    :title="kind === 'house' ? title : undefined"
    @click.stop="emit('select')"
  >
    <span class="chm__body" aria-hidden="true">{{ label }}</span>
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

/* можно посетить — акцентная обводка */
.chm.is-visit.chm--house:not(.chm--pin) .chm__body {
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
  .chm__body {
    transition: none;
  }
}
</style>
