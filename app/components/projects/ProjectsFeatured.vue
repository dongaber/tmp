<script setup lang="ts">
/**
 * Featured — один проект в фокусе.
 * Главный проект подборки (первый featured, иначе первый по порядку):
 * большой кадр с мини-галереей, паспорт и описание. Остальные — компактный
 * указатель ниже. Фильтр — нативный select: короткая форма, полная доступность.
 *
 * GSAP: только раскрытие главного кадра при прокрутке (scrub, обратимо).
 * Контекст ревертится при размонтировании; при reduced motion не создаётся.
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { HouseProject, TechnologyFilter } from '~/types/project'
import { PROJECTS_COPY, PROJECTS_HOME_LIMIT } from '~/data/projects'
import { pickFeatured, projectHref, useProjectCatalog } from '~/composables/projects/useProjectCatalog'
import {
  formatArea,
  formatBathrooms,
  formatBedrooms,
  formatFloors,
  formatPrice,
  formatProjectsCount,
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
const selectId = `${uid}-tech`

const { technology, categories, emptyTitle, filtered, visible, remaining, isEmpty, total, catalogHref, select } = useProjectCatalog({
  projects: () => props.projects,
  limit: () => props.limit,
})

const lead = computed(() => pickFeatured(visible.value))
const rest = computed(() => visible.value.filter((p) => p.id !== lead.value?.id))

/** Кадры главного проекта: обложка + галерея без повторов. */
const shots = computed(() => {
  const p = lead.value
  if (!p) return []
  const all = [p.coverImage, ...p.gallery]
  return all.filter((img, i) => all.findIndex((o) => o.src === img.src && o.focus === img.focus) === i)
})
const shot = ref(0)
watch(lead, () => (shot.value = 0))

function onSelect(event: Event) {
  select((event.target as HTMLSelectElement).value as TechnologyFilter)
}

/* ---------- Раскрытие главного кадра ---------- */
const media = ref<HTMLElement | null>(null)
let ctx: gsap.Context | null = null

onMounted(() => {
  gsap.registerPlugin(ScrollTrigger)
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  ctx = gsap.context(() => {
    const el = media.value
    if (!el) return
    gsap.fromTo(
      el,
      { clipPath: 'inset(10% 8% 10% 8%)' },
      {
        clipPath: 'inset(0% 0% 0% 0%)',
        ease: 'none',
        scrollTrigger: { trigger: el, start: 'top 95%', end: 'top 35%', scrub: 0.6 },
      },
    )
    gsap.fromTo(
      el.querySelector('[data-shot]'),
      { scale: 1.12 },
      { scale: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 95%', end: 'top 35%', scrub: 0.6 } },
    )
  })
})

// Высота секции меняется вместе с подборкой — триггерам ниже нужны новые позиции.
watch(technology, async () => {
  await nextTick()
  ScrollTrigger.refresh()
})

onBeforeUnmount(() => {
  ctx?.revert()
  ctx = null
})

const SIZES_MAIN = '(max-width: 1023px) 92vw, 58vw'
const SIZES_THUMB = '120px'
</script>

<template>
  <section class="pf" :aria-labelledby="titleId">
    <div class="pf__inner">
      <header class="pf__head">
        <h2 :id="titleId" class="pf__title">
          <span class="pf__kicker">{{ PROJECTS_COPY.kicker }}</span>
          Проект в фокусе
        </h2>
        <div class="pf__filter">
          <label class="pf__filter-label" :for="selectId">Технология</label>
          <div class="pf__select-wrap">
            <select :id="selectId" class="pf__select" :value="technology" @change="onSelect">
              <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.label }} ({{ c.count }})</option>
            </select>
            <span class="pf__select-icon" aria-hidden="true">↓</span>
          </div>
        </div>
      </header>

      <p class="doma-sr-only" aria-live="polite">{{ resultsAnnouncement(visible.length, filtered.length) }}</p>

      <div v-if="isEmpty || !lead" class="pf__empty">
        <p class="pf__empty-title">{{ emptyTitle }}</p>
        <p class="pf__empty-text">{{ PROJECTS_COPY.empty.text }}</p>
        <div class="pf__actions">
          <button v-if="technology !== 'all' && total > 0" type="button" class="pf__btn" @click="select('all')">
            {{ PROJECTS_COPY.empty.reset }}
          </button>
          <a class="pf__btn pf__btn--ghost" :href="PROJECTS_COPY.consult.href">{{ PROJECTS_COPY.consult.label }}</a>
        </div>
      </div>

      <template v-else>
        <article class="pf__lead">
          <div class="pf__visual">
            <div ref="media" class="pf__media">
              <div class="pf__shot" data-shot>
                <Transition name="pf-fade">
                  <ProjectPicture
                    :key="`${lead.id}-${shot}`"
                    class="pf__picture"
                    :image="shots[shot] ?? lead.coverImage"
                    :sizes="SIZES_MAIN"
                    fit="contain"
                  />
                </Transition>
              </div>
            </div>
            <div v-if="shots.length > 1" class="pf__thumbs" role="group" :aria-label="`Кадры проекта «${lead.title}»`">
              <button
                v-for="(img, i) in shots"
                :key="`${img.src}-${img.focus ?? ''}`"
                type="button"
                class="pf__thumb"
                :aria-pressed="shot === i"
                :aria-label="`Кадр ${i + 1}: ${img.alt}`"
                @click="shot = i"
              >
                <ProjectPicture :image="img" :sizes="SIZES_THUMB" fit="contain" decorative />
              </button>
            </div>
          </div>

          <div class="pf__info">
            <p class="pf__badge">{{ technologyLabel(lead) }}</p>
            <h3 class="pf__name">{{ lead.title }}</h3>
            <p class="pf__desc">{{ lead.description }}</p>
            <dl class="pf__specs">
              <div><dt>Площадь</dt><dd>{{ formatArea(lead) }}</dd></div>
              <div><dt>Этажность</dt><dd>{{ formatFloors(lead) }}</dd></div>
              <div><dt>Спальни</dt><dd>{{ formatBedrooms(lead) }}</dd></div>
              <div><dt>Санузлы</dt><dd>{{ formatBathrooms(lead) }}</dd></div>
            </dl>
            <ul class="pf__tags" aria-label="Особенности">
              <li v-for="t in lead.tags" :key="t">{{ t }}</li>
            </ul>
            <div class="pf__actions">
              <NuxtLink class="pf__btn" :to="projectHref(lead)">
                {{ PROJECTS_COPY.open }}<span class="doma-sr-only"> «{{ lead.title }}»</span>
              </NuxtLink>
              <p class="pf__price">{{ formatPrice(lead) }}</p>
            </div>
          </div>
        </article>

        <div v-if="rest.length" class="pf__more">
          <h3 class="pf__more-title">Ещё в подборке</h3>
          <ul class="pf__index">
            <li v-for="p in rest" :key="p.id" class="pf__row">
              <div class="pf__row-thumb">
                <ProjectPicture :image="p.coverImage" sizes="160px" fit="contain" decorative />
              </div>
              <h4 class="pf__row-name">
                <NuxtLink class="pf__stretch" :to="projectHref(p)">{{ p.title }}</NuxtLink>
              </h4>
              <p class="pf__row-meta">{{ technologyShort(p) }} · {{ formatArea(p) }} · {{ formatBedrooms(p) }}</p>
              <span class="pf__row-arrow" aria-hidden="true">↗</span>
            </li>
          </ul>
        </div>
      </template>

      <footer class="pf__foot">
        <NuxtLink class="pf__catalog" :to="catalogHref">
          {{ PROJECTS_COPY.catalog }}
          <span class="pf__catalog-note">
            {{ remaining > 0 ? `+${remaining} в подборке` : formatProjectsCount(total) }}
          </span>
        </NuxtLink>
      </footer>
    </div>
  </section>
</template>

<style scoped>
.pf {
  --bg: #f7f6f2;
  --ink: #1b1d1b;
  --muted: rgb(27 29 27 / 0.6);
  --rule: rgb(27 29 27 / 0.14);
  --panel: #ecebe6;
  --bronze: #8a6a3f;
  --gutter: clamp(1rem, 0.5rem + 2.2vw, 3.5rem);

  background: var(--bg);
  color: var(--ink);
  font-family: 'Manrope Variable', 'Manrope', var(--doma-font-sans);
}

.pf__inner {
  max-inline-size: var(--doma-max-width);
  margin-inline: auto;
  padding: var(--doma-space-xl) var(--gutter);
}

/* ===== Шапка ===== */
.pf__head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-end;
  gap: var(--doma-space-sm) var(--doma-space-md);
  margin-block-end: var(--doma-space-md);
}

.pf__title {
  display: grid;
  gap: 0.75rem;
  margin: 0;
  font-size: var(--doma-fs-2xl);
  font-weight: 800;
  line-height: 0.92;
  letter-spacing: -0.05em;
}

.pf__kicker {
  color: var(--bronze);
  font-size: var(--doma-fs-xs);
  font-weight: 700;
  letter-spacing: 0.16em;
  line-height: 1;
  text-transform: uppercase;
}

.pf__filter {
  display: grid;
  gap: 0.35rem;
}

.pf__filter-label {
  color: var(--muted);
  font-size: var(--doma-fs-xs);
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.pf__select-wrap {
  position: relative;
}

.pf__select {
  appearance: none;
  min-inline-size: min(20rem, 80vw);
  min-block-size: 3rem;
  padding: 0 2.75rem 0 1rem;
  border: 1px solid var(--ink);
  border-radius: 0;
  background: var(--bg);
  color: inherit;
  font: inherit;
  font-size: var(--doma-fs-sm);
  font-weight: 600;
  cursor: pointer;
}

.pf__select-icon {
  position: absolute;
  inset-block: 0;
  inset-inline-end: 1rem;
  display: grid;
  place-items: center;
  pointer-events: none;
}

/* ===== Главный проект ===== */
.pf__lead {
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  gap: var(--doma-space-md);
  align-items: start;
}

.pf__visual {
  display: grid;
  gap: 0.75rem;
}

.pf__media {
  aspect-ratio: 16 / 11;
  overflow: hidden;
  background: var(--panel);
}

.pf__shot {
  position: relative;
  block-size: 100%;
}

.pf__picture {
  position: absolute;
  inset: 6% 4%;
}

.pf__thumbs {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(3.25rem, 1fr));
  gap: 0.5rem;
}

.pf__thumb {
  aspect-ratio: 4 / 3;
  padding: 0.35rem;
  border: 1px solid transparent;
  background: var(--panel);
  cursor: pointer;
  transition: border-color 0.25s;
}

.pf__thumb[aria-pressed='true'] {
  border-color: var(--ink);
}

.pf__thumb :deep(.pp) {
  block-size: 100%;
}

.pf__info {
  display: grid;
  gap: var(--doma-space-sm);
  position: sticky;
  inset-block-start: var(--doma-space-md);
}

.pf__badge {
  justify-self: start;
  margin: 0;
  padding: 0.35rem 0.7rem;
  border: 1px solid var(--bronze);
  color: var(--bronze);
  font-size: var(--doma-fs-xs);
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.pf__name {
  margin: 0;
  font-size: clamp(2.75rem, 1rem + 5vw, 7.5rem);
  font-weight: 800;
  line-height: 0.88;
  letter-spacing: -0.055em;
}

.pf__desc {
  margin: 0;
  max-inline-size: 46ch;
  font-size: var(--doma-fs-md);
  line-height: 1.55;
}

.pf__specs {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  margin: 0;
  border-block-start: 1px solid var(--ink);
}

.pf__specs > div {
  display: grid;
  gap: 0.2rem;
  padding-block: 0.8rem;
  border-block-end: 1px solid var(--rule);
}

.pf__specs dt {
  color: var(--muted);
  font-size: var(--doma-fs-xs);
}

.pf__specs dd {
  margin: 0;
  font-size: var(--doma-fs-md);
  font-weight: 700;
}

.pf__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.pf__tags li {
  padding: 0.35rem 0.65rem;
  background: var(--panel);
  font-size: var(--doma-fs-xs);
  font-weight: 600;
}

.pf__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem 1.25rem;
}

.pf__price {
  margin: 0;
  color: var(--muted);
  font-size: var(--doma-fs-sm);
}

.pf__btn {
  display: inline-flex;
  align-items: center;
  min-block-size: 3.25rem;
  padding-inline: 1.75rem;
  border: 1px solid var(--ink);
  background: var(--ink);
  color: var(--bg);
  font: inherit;
  font-weight: 700;
  text-decoration: none;
  cursor: pointer;
  transition: background-color 0.3s, color 0.3s;
}

.pf__btn:hover {
  background: var(--bronze);
  border-color: var(--bronze);
}

.pf__btn--ghost {
  background: transparent;
  color: var(--ink);
}

@media (max-width: 1023px) {
  .pf__lead {
    grid-template-columns: minmax(0, 1fr);
  }

  .pf__info {
    position: static;
  }
}

/* ===== Указатель остальных ===== */
.pf__more {
  margin-block-start: var(--doma-space-lg);
}

.pf__more-title {
  margin: 0 0 var(--doma-space-sm);
  font-size: var(--doma-fs-xs);
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.pf__index {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: var(--doma-space-md);
  margin: 0;
  padding: 0;
  list-style: none;
  border-block-start: 1px solid var(--ink);
}

@media (max-width: 767px) {
  .pf__index {
    grid-template-columns: minmax(0, 1fr);
  }
}

.pf__row {
  position: relative;
  display: grid;
  grid-template-columns: 5.5rem minmax(0, 1fr) auto;
  grid-template-rows: auto auto;
  align-items: center;
  column-gap: 1rem;
  padding-block: 0.75rem;
  border-block-end: 1px solid var(--rule);
}

.pf__row-thumb {
  grid-row: span 2;
  aspect-ratio: 4 / 3;
  padding: 0.25rem;
  background: var(--panel);
}

.pf__row-thumb :deep(.pp) {
  block-size: 100%;
}

.pf__row-name {
  align-self: end;
  margin: 0;
  font-size: var(--doma-fs-lg);
  font-weight: 700;
  letter-spacing: -0.03em;
}

.pf__row-meta {
  align-self: start;
  margin: 0.2rem 0 0;
  color: var(--muted);
  font-size: var(--doma-fs-sm);
}

.pf__row-arrow {
  grid-column: 3;
  grid-row: 1 / span 2;
  font-size: var(--doma-fs-lg);
  transition: transform 0.35s var(--doma-ease-out), color 0.3s;
}

.pf__stretch {
  color: inherit;
  text-decoration: none;
}

.pf__stretch::after {
  content: '';
  position: absolute;
  inset: 0;
}

@media (hover: hover) {
  .pf__row:hover .pf__row-arrow {
    color: var(--bronze);
    transform: translate(0.2rem, -0.2rem);
  }
}

.pf__stretch:focus-visible {
  outline: none;
}

.pf__row:has(.pf__stretch:focus-visible) {
  outline: 2px solid var(--ink);
  outline-offset: 2px;
}

/* ===== Пусто и подвал ===== */
.pf__empty {
  display: grid;
  justify-items: start;
  gap: 0.75rem;
  padding: var(--doma-space-lg) var(--doma-space-md);
  background: var(--panel);
}

.pf__empty-title {
  margin: 0;
  font-size: var(--doma-fs-lg);
  font-weight: 700;
}

.pf__empty-text {
  margin: 0;
  max-inline-size: 46ch;
  color: var(--muted);
}

.pf__foot {
  display: flex;
  justify-content: flex-end;
  margin-block-start: var(--doma-space-md);
}

.pf__catalog {
  display: inline-flex;
  align-items: baseline;
  gap: 0.75rem;
  min-block-size: 3rem;
  padding-block: 0.6rem;
  border-block-end: 2px solid var(--ink);
  color: inherit;
  font-size: var(--doma-fs-lg);
  font-weight: 800;
  letter-spacing: -0.02em;
  text-decoration: none;
}

.pf__catalog-note {
  color: var(--muted);
  font-size: var(--doma-fs-xs);
  font-weight: 600;
  letter-spacing: 0;
}

.pf__select:focus-visible,
.pf__thumb:focus-visible,
.pf__btn:focus-visible,
.pf__catalog:focus-visible {
  outline: 2px solid var(--bronze);
  outline-offset: 3px;
}

.pf-fade-enter-active,
.pf-fade-leave-active {
  transition: opacity 0.4s;
}

.pf-fade-enter-from,
.pf-fade-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .pf-fade-enter-active,
  .pf-fade-leave-active,
  .pf__btn,
  .pf__row-arrow,
  .pf__thumb {
    transition: none;
  }
}
</style>
