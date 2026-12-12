<script setup lang="ts">
/**
 * Showroom — интерактивный зал проектов.
 * Слева список-вкладки (tablist), справа «студия»: выбранный дом на
 * подиуме и крупный паспорт проекта. Проект выбирается наведением,
 * кликом и стрелками ↑/↓ (Home/End) — по шаблону WAI-ARIA Tabs.
 */
import { computed, nextTick, ref, useId, watch } from 'vue'
import type { HouseProject } from '~/types/project'
import { PROJECTS_COPY, PROJECTS_HOME_LIMIT } from '~/data/projects'
import { projectHref, useProjectCatalog } from '~/composables/projects/useProjectCatalog'
import {
  formatArea,
  formatPrice,
  pad2,
  plural,
  resultsAnnouncement,
  technologyLabel,
  technologyShort,
} from '~/composables/projects/format'
import ProjectPicture from '~/components/projects/ProjectPicture.vue'

const props = withDefaults(defineProps<{ projects?: readonly HouseProject[]; limit?: number }>(), {
  projects: undefined,
  limit: PROJECTS_HOME_LIMIT,
})

const uid = useId()
const titleId = `${uid}-title`
const tabId = (p: HouseProject) => `${uid}-tab-${p.id}`
const panelId = `${uid}-panel`

const { technology, categories, emptyTitle, filtered, visible, remaining, isEmpty, total, catalogHref, select } = useProjectCatalog({
  projects: () => props.projects,
  limit: () => props.limit,
})

const activeId = ref<string | undefined>(visible.value[0]?.id)
const active = computed(() => visible.value.find((p) => p.id === activeId.value) ?? visible.value[0])

// Новый фильтр — первый проект подборки на подиуме.
watch(visible, (list) => {
  if (!list.some((p) => p.id === activeId.value)) activeId.value = list[0]?.id
})

const tabs = ref<HTMLButtonElement[]>([])
const stage = ref<HTMLElement | null>(null)

function show(p: HouseProject) {
  activeId.value = p.id
}

/** Клик: на узких экранах студия над списком — возвращаем её в поле зрения. */
function choose(p: HouseProject) {
  show(p)
  const el = stage.value
  if (!el || !window.matchMedia('(max-width: 899px)').matches) return
  if (el.getBoundingClientRect().top < 0) {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollIntoView({ behavior: reduce ? 'instant' : 'smooth', block: 'start' })
  }
}

function onTabsKeydown(event: KeyboardEvent) {
  const keys = ['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'Home', 'End']
  if (!keys.includes(event.key) || !visible.value.length) return
  event.preventDefault()
  const list = visible.value
  const i = Math.max(0, list.findIndex((p) => p.id === active.value?.id))
  const last = list.length - 1
  let next = i
  if (event.key === 'Home') next = 0
  else if (event.key === 'End') next = last
  else if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = i === last ? 0 : i + 1
  else next = i === 0 ? last : i - 1
  show(list[next]!)
  nextTick(() => tabs.value[next]?.focus())
}

const specs = computed(() => {
  const p = active.value
  if (!p) return []
  return [
    { value: String(p.area), unit: 'м²', label: 'общая площадь' },
    { value: String(p.floors), unit: '', label: plural(p.floors, ['этаж', 'этажа', 'этажей']) },
    { value: String(p.bedrooms), unit: '', label: plural(p.bedrooms, ['спальня', 'спальни', 'спален']) },
    { value: String(p.bathrooms), unit: '', label: plural(p.bathrooms, ['санузел', 'санузла', 'санузлов']) },
  ]
})

const SIZES = '(max-width: 899px) 92vw, 56vw'
</script>

<template>
  <section class="ps" :aria-labelledby="titleId">
    <div class="ps__inner">
      <header class="ps__head">
        <p class="ps__kicker">{{ PROJECTS_COPY.kicker }} · шоурум</p>
        <h2 :id="titleId" class="ps__title">Выберите дом</h2>
        <div class="ps__filters" role="group" aria-label="Технология строительства">
          <button
            v-for="c in categories"
            :key="c.id"
            type="button"
            class="ps__seg"
            :aria-pressed="technology === c.id"
            @click="select(c.id)"
          >
            {{ c.id === 'all' ? 'Все' : c.short }}
            <span class="ps__seg-count">{{ c.count }}</span>
          </button>
        </div>
      </header>

      <p class="doma-sr-only" aria-live="polite">{{ resultsAnnouncement(visible.length, filtered.length) }}</p>

      <div v-if="isEmpty" class="ps__empty">
        <p class="ps__empty-title">{{ emptyTitle }}</p>
        <p class="ps__empty-text">{{ PROJECTS_COPY.empty.text }}</p>
        <div class="ps__actions">
          <button v-if="technology !== 'all' && total > 0" type="button" class="ps__btn" @click="select('all')">
            {{ PROJECTS_COPY.empty.reset }}
          </button>
          <a class="ps__btn ps__btn--ghost" :href="PROJECTS_COPY.consult.href">{{ PROJECTS_COPY.consult.label }}</a>
        </div>
      </div>

      <div v-else class="ps__hall">
        <div
          class="ps__list"
          role="tablist"
          aria-orientation="vertical"
          :aria-labelledby="titleId"
          @keydown="onTabsKeydown"
        >
          <button
            v-for="(p, i) in visible"
            :id="tabId(p)"
            :key="p.id"
            ref="tabs"
            type="button"
            role="tab"
            class="ps__tab"
            :aria-selected="active?.id === p.id"
            :aria-controls="panelId"
            :tabindex="active?.id === p.id ? 0 : -1"
            @click="choose(p)"
            @focus="show(p)"
            @mouseenter="show(p)"
          >
            <span class="ps__tab-num" aria-hidden="true">{{ pad2(i + 1) }}</span>
            <span class="ps__tab-name">{{ p.title }}</span>
            <span class="ps__tab-meta">{{ technologyShort(p) }} · {{ formatArea(p) }}</span>
          </button>

          <NuxtLink class="ps__catalog" :to="catalogHref">
            {{ PROJECTS_COPY.catalog }}
            <span v-if="remaining > 0" class="ps__catalog-more">+{{ remaining }}</span>
            <span aria-hidden="true">→</span>
          </NuxtLink>
        </div>

        <div
          v-if="active"
          :id="panelId"
          ref="stage"
          class="ps__stage"
          role="tabpanel"
          :aria-labelledby="tabId(active)"
        >
          <div class="ps__studio">
            <Transition name="ps-swap">
              <ProjectPicture
                :key="active.id"
                class="ps__picture"
                :image="active.coverImage"
                :sizes="SIZES"
                fit="contain"
              />
            </Transition>
            <span class="ps__floor" aria-hidden="true" />
            <p class="ps__tech">{{ technologyLabel(active) }}</p>
          </div>

          <div class="ps__passport">
            <h3 class="ps__name">{{ active.title }}</h3>
            <dl class="ps__specs">
              <div v-for="s in specs" :key="s.label" class="ps__spec">
                <dt class="ps__spec-label">{{ s.label }}</dt>
                <dd class="ps__spec-value">
                  {{ s.value }}<span v-if="s.unit" class="ps__spec-unit">{{ s.unit }}</span>
                </dd>
              </div>
            </dl>
            <p class="ps__desc">{{ active.description }}</p>
            <div class="ps__actions">
              <NuxtLink class="ps__btn" :to="projectHref(active)">
                {{ PROJECTS_COPY.open }}<span class="doma-sr-only"> «{{ active.title }}»</span>
              </NuxtLink>
              <p class="ps__price">{{ formatPrice(active) }}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.ps {
  --bg: #e8e7e3;
  --ink: #1f2220;
  --muted: rgb(31 34 32 / 0.58);
  --rule: rgb(31 34 32 / 0.14);
  --studio: #f6f5f2;
  --gutter: clamp(1rem, 0.5rem + 2.2vw, 3.5rem);

  background: var(--bg);
  color: var(--ink);
  font-family: 'Manrope Variable', 'Manrope', var(--doma-font-sans);
}

.ps__inner {
  max-inline-size: var(--doma-max-width);
  margin-inline: auto;
  padding: var(--doma-space-xl) var(--gutter);
}

/* ===== Шапка ===== */
.ps__head {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: end;
  gap: var(--doma-space-sm) var(--doma-space-md);
  margin-block-end: var(--doma-space-md);
}

.ps__kicker {
  grid-column: 1 / -1;
  margin: 0;
  color: var(--muted);
  font-size: var(--doma-fs-xs);
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.ps__title {
  margin: 0;
  font-size: var(--doma-fs-2xl);
  font-weight: 700;
  line-height: 0.95;
  letter-spacing: -0.045em;
}

.ps__filters {
  display: inline-flex;
  flex-wrap: wrap;
  border: 1px solid var(--ink);
}

.ps__seg {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  min-block-size: 2.75rem;
  padding-inline: 1rem;
  border: 0;
  border-inline-start: 1px solid var(--ink);
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: var(--doma-fs-sm);
  font-weight: 600;
  cursor: pointer;
}

.ps__seg:first-child {
  border-inline-start: 0;
}

.ps__seg[aria-pressed='true'] {
  background: var(--ink);
  color: var(--studio);
}

.ps__seg-count {
  font-size: var(--doma-fs-xs);
  font-weight: 400;
  opacity: 0.65;
}

@media (max-width: 767px) {
  .ps__head {
    grid-template-columns: minmax(0, 1fr);
  }

  .ps__filters {
    justify-self: start;
  }
}

/* ===== Зал ===== */
.ps__hall {
  display: grid;
  grid-template-columns: minmax(16rem, 4fr) minmax(0, 8fr);
  gap: var(--doma-space-sm);
  align-items: start;
}

.ps__list {
  display: grid;
  border-block-start: 1px solid var(--ink);
}

.ps__tab {
  position: relative;
  display: grid;
  grid-template-columns: 2.5rem minmax(0, 1fr);
  align-items: baseline;
  row-gap: 0.2rem;
  padding: 1rem 0.75rem 1rem 0;
  border: 0;
  border-block-end: 1px solid var(--rule);
  background: none;
  color: var(--muted);
  font: inherit;
  text-align: start;
  cursor: pointer;
  transition: color 0.25s, padding 0.4s var(--doma-ease-out);
}

.ps__tab::before {
  content: '';
  position: absolute;
  inset-block: -1px;
  inset-inline-start: -0.75rem;
  inline-size: 3px;
  background: var(--ink);
  transform: scaleY(0);
  transition: transform 0.35s var(--doma-ease-out);
}

.ps__tab[aria-selected='true'] {
  padding-inline-start: 0.5rem;
  color: var(--ink);
}

.ps__tab[aria-selected='true']::before {
  transform: scaleY(1);
}

.ps__tab-num {
  grid-row: span 2;
  font-size: var(--doma-fs-xs);
  font-variant-numeric: tabular-nums;
}

.ps__tab-name {
  font-size: var(--doma-fs-lg);
  font-weight: 600;
  letter-spacing: -0.02em;
}

.ps__tab-meta {
  font-size: var(--doma-fs-xs);
}

.ps__catalog {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  min-block-size: 3rem;
  margin-block-start: var(--doma-space-sm);
  color: inherit;
  font-weight: 600;
  text-decoration: none;
}

.ps__catalog-more {
  font-size: var(--doma-fs-xs);
  opacity: 0.6;
}

/* ===== Студия ===== */
.ps__stage {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  background: var(--studio);
  scroll-margin-block-start: 1rem;
}

.ps__studio {
  position: relative;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  /* студийная подсветка за домом */
  background: radial-gradient(70% 70% at 50% 40%, #fff 0%, var(--studio) 70%);
}

.ps__picture {
  position: absolute;
  inset: 4% 3% 6%;
  z-index: 1;
}

.ps__floor {
  position: absolute;
  inset-inline: 10%;
  inset-block-end: 9%;
  block-size: 8%;
  border-radius: 50%;
  background: radial-gradient(closest-side, rgb(31 34 32 / 0.16), transparent);
}

.ps__tech {
  position: absolute;
  inset-block-start: 1rem;
  inset-inline-start: 1.25rem;
  z-index: 2;
  margin: 0;
  font-size: var(--doma-fs-xs);
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.ps__passport {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: var(--doma-space-sm) var(--doma-space-md);
  padding: var(--doma-space-md);
  border-block-start: 1px solid var(--rule);
}

.ps__name {
  grid-column: 1 / -1;
  margin: 0;
  font-size: var(--doma-fs-xl);
  font-weight: 700;
  line-height: 1;
  letter-spacing: -0.04em;
}

.ps__specs {
  grid-column: 1 / -1;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  margin: 0;
  border-block: 1px solid var(--rule);
}

.ps__spec {
  display: flex;
  flex-direction: column-reverse;
  gap: 0.25rem;
  padding: 0.9rem 0.75rem;
  border-inline-start: 1px solid var(--rule);
}

.ps__spec:first-child {
  padding-inline-start: 0;
  border-inline-start: 0;
}

.ps__spec-label {
  color: var(--muted);
  font-size: var(--doma-fs-xs);
}

.ps__spec-value {
  margin: 0;
  font-size: var(--doma-fs-xl);
  font-weight: 300;
  line-height: 1;
  letter-spacing: -0.04em;
  font-variant-numeric: tabular-nums;
}

.ps__spec-unit {
  margin-inline-start: 0.15em;
  font-size: 0.45em;
  font-weight: 500;
  letter-spacing: 0;
}

.ps__desc {
  margin: 0;
  color: var(--muted);
  font-size: var(--doma-fs-sm);
  line-height: 1.55;
}

.ps__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  align-self: end;
  gap: 0.75rem 1.25rem;
}

.ps__price {
  margin: 0;
  color: var(--muted);
  font-size: var(--doma-fs-sm);
}

.ps__btn {
  display: inline-flex;
  align-items: center;
  min-block-size: 3rem;
  padding-inline: 1.5rem;
  border: 1px solid var(--ink);
  background: var(--ink);
  color: var(--studio);
  font: inherit;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
}

.ps__btn--ghost {
  background: transparent;
  color: var(--ink);
}

.ps__empty {
  display: grid;
  justify-items: start;
  gap: 0.75rem;
  padding: var(--doma-space-lg) var(--doma-space-md);
  background: var(--studio);
}

.ps__empty-title {
  margin: 0;
  font-size: var(--doma-fs-lg);
  font-weight: 600;
}

.ps__empty-text {
  margin: 0;
  max-inline-size: 46ch;
  color: var(--muted);
}

@media (max-width: 899px) {
  .ps__hall {
    grid-template-columns: minmax(0, 1fr);
  }

  .ps__stage {
    order: -1;
  }

  .ps__tab:hover {
    color: inherit;
  }
}

@media (max-width: 639px) {
  .ps__passport {
    grid-template-columns: minmax(0, 1fr);
    padding: var(--doma-space-sm);
  }

  .ps__specs {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .ps__spec:nth-child(3) {
    padding-inline-start: 0;
    border-inline-start: 0;
  }

  .ps__spec:nth-child(n + 3) {
    border-block-start: 1px solid var(--rule);
  }
}

.ps__seg:focus-visible,
.ps__tab:focus-visible,
.ps__btn:focus-visible,
.ps__catalog:focus-visible {
  outline: 2px solid var(--ink);
  outline-offset: 2px;
}

/* ===== Смена дома на подиуме ===== */
.ps-swap-enter-active,
.ps-swap-leave-active {
  transition: opacity 0.45s, transform 0.6s var(--doma-ease-out);
}

.ps-swap-enter-from {
  opacity: 0;
  transform: translateX(3%);
}

.ps-swap-leave-to {
  opacity: 0;
  transform: translateX(-3%);
}

@media (prefers-reduced-motion: reduce) {
  .ps-swap-enter-active,
  .ps-swap-leave-active,
  .ps__tab,
  .ps__tab::before {
    transition: none;
  }

  .ps-swap-enter-from,
  .ps-swap-leave-to {
    transform: none;
  }
}
</style>
