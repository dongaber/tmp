<script setup lang="ts">
/**
 * Фильтры: технология строительства (радиогруппа на нативных input)
 * и «Можно посетить» (переключатель). Внешний вид — через tone/variant.
 */
import { useId } from 'vue'
import type { TechnologyFilter } from '~/types/project'
import { COMPLETED_HOUSES_COPY as COPY } from '~/data/completed-houses'

const technology = defineModel<TechnologyFilter>('technology', { required: true })
const visitOnly = defineModel<boolean>('visitOnly', { required: true })

withDefaults(
  defineProps<{
    options: { id: TechnologyFilter; label: string; count: number }[]
    visitCount: number
    tone?: 'light' | 'dark'
    variant?: 'line' | 'pill' | 'mono' | 'stack'
    /** Подписи вместо коротких: «Газосиликатный блок» вместо «Газобетон». */
    optionLabels?: Partial<Record<TechnologyFilter, string>>
    visitLabel?: string
    /** Показывать количество у вариантов. */
    counts?: boolean
  }>(),
  { tone: 'light', variant: 'pill', counts: true },
)

const uid = useId()
</script>

<template>
  <div class="chf" :class="[`chf--${tone}`, `chf--${variant}`]">
    <fieldset class="chf__group">
      <legend class="doma-sr-only">{{ COPY.filters.technology }}</legend>
      <label v-for="o in options" :key="o.id" class="chf__opt" :class="{ 'is-empty': !o.count }">
        <input
          v-model="technology"
          class="chf__input"
          type="radio"
          :name="`${uid}-tech`"
          :value="o.id"
        >
        <span class="chf__chip">
          {{ optionLabels?.[o.id] ?? o.label }}<span v-if="counts" class="chf__count">{{ o.count }}</span>
        </span>
      </label>
    </fieldset>

    <label v-if="visitCount" class="chf__switch">
      <input v-model="visitOnly" class="chf__input" type="checkbox" role="switch">
      <span class="chf__track" aria-hidden="true"><span class="chf__thumb" /></span>
      <span class="chf__switch-label">{{ visitLabel ?? COPY.filters.visitOnly }}</span>
    </label>
  </div>
</template>

<style scoped>
.chf {
  --chf-fg: #242824;
  --chf-muted: rgb(36 40 36 / 0.55);
  --chf-line: rgb(36 40 36 / 0.18);
  --chf-on-bg: #242824;
  --chf-on-fg: #f5f3ee;
  --chf-accent: #68725b;

  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem 1.25rem;
  color: var(--chf-fg);
  font-size: var(--doma-fs-sm);
}

.chf--dark {
  --chf-fg: #f5f3ee;
  --chf-muted: rgb(245 243 238 / 0.6);
  --chf-line: rgb(245 243 238 / 0.24);
  --chf-on-bg: #f5f3ee;
  --chf-on-fg: #1d221b;
  --chf-accent: #c9a77c;
}

.chf__group {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
  min-inline-size: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.chf__input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}

.chf__opt {
  position: relative;
  cursor: pointer;
}

.chf__chip {
  display: inline-flex;
  align-items: baseline;
  gap: 0.4em;
  min-block-size: 40px;
  align-items: center;
  padding: 0 0.95rem;
  border: 1px solid var(--chf-line);
  border-radius: 999px;
  font-weight: 600;
  transition: background-color 0.2s ease, color 0.2s ease, border-color 0.2s ease;
}

.chf__count {
  color: var(--chf-muted);
  font-size: 0.85em;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

.chf__input:checked + .chf__chip {
  border-color: var(--chf-on-bg);
  background: var(--chf-on-bg);
  color: var(--chf-on-fg);
}

.chf__input:checked + .chf__chip .chf__count {
  color: inherit;
  opacity: 0.6;
}

.chf__opt.is-empty .chf__chip {
  opacity: 0.45;
}

.chf__input:focus-visible + .chf__chip,
.chf__input:focus-visible + .chf__track {
  outline: 2px solid var(--chf-accent);
  outline-offset: 2px;
}

/* line — подчёркнутые вкладки */
.chf--line .chf__group {
  gap: 0 1.25rem;
}

.chf--line .chf__chip {
  padding: 0;
  border: 0;
  border-block-end: 1px solid transparent;
  border-radius: 0;
}

.chf--line .chf__input:checked + .chf__chip {
  border-block-end-color: currentColor;
  background: transparent;
  color: var(--chf-fg);
}

/* mono — технические подписи */
.chf--mono {
  font-family: 'JetBrains Mono Variable', 'JetBrains Mono', var(--doma-font-mono);
  font-size: var(--doma-fs-xs);
  letter-spacing: 0.02em;
  text-transform: uppercase;
}

.chf--mono .chf__chip {
  border-radius: 2px;
  font-weight: 500;
}

/* stack — вертикальный список (компактная панель поверх карты) */
.chf--stack {
  flex-direction: column;
  align-items: stretch;
  gap: 0.5rem;
}

.chf--stack .chf__group {
  flex-direction: column;
  gap: 2px;
}

.chf--stack .chf__chip {
  justify-content: space-between;
  inline-size: 100%;
  min-block-size: 38px;
  padding: 0 0.75rem;
  border: 0;
  border-radius: 8px;
}

.chf--stack .chf__opt:hover .chf__chip {
  background: rgb(36 40 36 / 0.05);
}

.chf--stack .chf__input:checked + .chf__chip {
  background: var(--chf-on-bg);
}

.chf--stack .chf__switch {
  padding: 0.5rem 0.75rem 0.25rem;
  border-block-start: 1px solid var(--chf-line);
}

/* переключатель */
.chf__switch {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  min-block-size: 40px;
  font-weight: 600;
  cursor: pointer;
}

.chf__track {
  position: relative;
  inline-size: 2.5rem;
  block-size: 1.4rem;
  border: 1px solid var(--chf-line);
  border-radius: 999px;
  transition: background-color 0.2s ease;
}

.chf__thumb {
  position: absolute;
  inset-block-start: 50%;
  inset-inline-start: 3px;
  inline-size: 1rem;
  block-size: 1rem;
  border-radius: 50%;
  background: var(--chf-muted);
  translate: 0 -50%;
  transition: translate 0.2s ease, background-color 0.2s ease;
}

.chf__input:checked + .chf__track {
  border-color: var(--chf-accent);
  background: var(--chf-accent);
}

.chf__input:checked + .chf__track .chf__thumb {
  background: #f5f3ee;
  translate: 1.05rem -50%;
}

@media (prefers-reduced-motion: reduce) {
  .chf__chip,
  .chf__track,
  .chf__thumb {
    transition: none;
  }
}
</style>
