<script setup lang="ts">
/**
 * Living Geography — «У каждого дома своя история».
 *
 * Асимметричная сетка: слева крупная фотография выбранного дома,
 * дополнительная галерея и история проекта (характеристики, рассказ,
 * отзыв владельцев в редакционной подаче, «Хочу посмотреть этот дом»);
 * справа карта в мягком контейнере — часть композиции, с фильтрами.
 * Под композицией — лента компактных фотографий других домов: выбор
 * меняет историю и активный маркер (карта плавно перелетает к дому).
 *
 * Мобильные: фильтры → карта → лента-переключатель → фото → история → отзыв.
 *
 * Контент: история — поле description, отзывы — только опубликованные с
 * согласия владельцев (сервер отфильтровывает остальные). Секция ничего
 * не придумывает: нет отзыва — нет блока отзыва.
 */
import { computed, ref, useId } from 'vue'
import { COMPLETED_HOUSES_COPY as COPY, COMPLETED_HOUSES_VARIANT_COPY } from '~/data/completed-houses'
import {
  formatHouseArea,
  formatHouseFloors,
  technologyLabelOf,
  useCompletedHouses,
  useListSync,
} from '~/composables/completed-houses/useCompletedHouses'
import { useInView } from '~/composables/advantages/useInView'
import CompletedHousesMap from '~/components/completed-houses/CompletedHousesMap.vue'
import CompletedHouseFilters from '~/components/completed-houses/CompletedHouseFilters.vue'
import CompletedHouseGallery from '~/components/completed-houses/CompletedHouseGallery.vue'
import CompletedHouseVisitForm from '~/components/completed-houses/CompletedHouseVisitForm.vue'
import CompletedHousesStatus from '~/components/completed-houses/CompletedHousesStatus.vue'
import ProjectPicture from '~/components/projects/ProjectPicture.vue'

const props = defineProps<{ demo?: boolean; simulate?: string; provider?: 'auto' | 'schematic' }>()
const V = COMPLETED_HOUSES_VARIANT_COPY.living
const CTA = 'Хочу посмотреть этот дом'
const uid = useId()

const m = useCompletedHouses({ demo: () => props.demo, simulate: () => props.simulate })
const { filtered, state, active, preferred, technology, visitOnly } = m

/** Показанная история: выбранный дом или рекомендуемый (featured). */
const story = computed(() => (active.value && filtered.value.includes(active.value) ? active.value : preferred.value))
const storyId = computed(() => story.value?.id ?? null)

const photos = computed(() => {
  const h = story.value
  if (!h) return []
  return h.gallery.length ? h.gallery : [h.coverImage]
})
const review = computed(() => story.value?.reviews[0] ?? null)
const reviewYear = computed(() => (review.value?.date ? new Date(review.value.date).getFullYear() : null))

const strip = ref<HTMLElement | null>(null)
useListSync(() => strip.value, m)

function pick(id: string) {
  m.select(id, 'list')
}

/* ---------- Последовательное появление ---------- */
const root = ref<HTMLElement | null>(null)
const { armed, inView } = useInView(root)
</script>

<template>
  <section
    ref="root"
    class="cliv"
    :class="{ 'is-armed': armed, 'is-in': inView }"
    :aria-labelledby="`${uid}-title`"
  >
    <div class="cliv__inner">
      <header class="cliv__head cliv__reveal" style="--i: 0">
        <p class="cliv__eyebrow">{{ V.kicker }}</p>
        <h2 :id="`${uid}-title`" class="cliv__title">{{ V.title }}</h2>
        <p class="cliv__lead">{{ V.lead }}</p>
        <p v-if="m.isDemo.value" class="cliv__demo">{{ COPY.demo }}</p>
      </header>

      <div class="cliv__grid">
        <!-- ===== Карта (справа на desktop, первой на мобильных) ===== -->
        <div class="cliv__geo cliv__reveal" style="--i: 2">
          <CompletedHouseFilters
            v-model:technology="technology"
            v-model:visit-only="visitOnly"
            class="cliv__filters"
            :options="m.technologyOptions.value"
            :visit-count="m.visitCount.value"
            :counts="false"
          />
          <p class="doma-sr-only" aria-live="polite">{{ m.announcement.value }}</p>
          <div class="cliv__map">
            <CompletedHousesMap
              :houses="filtered"
              :active-id="storyId"
              appearance="home"
              :padding="56"
              :provider="provider"
              @select="m.select($event, 'map')"
            />
          </div>
          <p class="cliv__privacy">{{ COPY.privacy }}</p>
        </div>

        <!-- ===== Лента других домов (под композицией; на мобильных — после карты) ===== -->
        <div class="cliv__others cliv__reveal" style="--i: 3">
          <p :id="`${uid}-others`" class="cliv__others-label">
            Другие построенные дома
            <span v-if="m.visitCount.value" class="cliv__legend">
              <span class="cliv__dot" aria-hidden="true" /> {{ COPY.visit.available }}
            </span>
          </p>
          <ul v-if="filtered.length" ref="strip" class="cliv__strip" :aria-labelledby="`${uid}-others`">
            <li v-for="h in filtered" :key="h.id" :data-house="h.id">
              <button
                type="button"
                class="cliv__thumb"
                :class="{ 'is-active': storyId === h.id }"
                :aria-pressed="storyId === h.id"
                @click="pick(h.id)"
              >
                <span class="cliv__thumb-pic">
                  <ProjectPicture
                    :image="h.coverImage"
                    sizes="12rem"
                    :fit="h.coverImage.cutout ? 'contain' : 'cover'"
                    decorative
                  />
                </span>
                <span class="cliv__thumb-name">
                  <span v-if="h.visitAvailable" class="cliv__dot" aria-hidden="true" />
                  {{ h.publicLocationLabel }}
                </span>
                <span class="cliv__thumb-meta">{{ formatHouseArea(h) }}</span>
                <span class="doma-sr-only">— {{ h.title }}{{ h.visitAvailable ? ', можно посетить' : '' }}</span>
              </button>
            </li>
          </ul>
          <CompletedHousesStatus v-else :state="state" @retry="m.refresh()" @reset="m.resetFilters()" />
        </div>

        <!-- ===== История выбранного дома ===== -->
        <article
          v-if="story"
          class="cliv__story cliv__reveal"
          style="--i: 1"
          :aria-labelledby="`${uid}-house`"
        >
          <CompletedHouseGallery
            class="cliv__gallery"
            :images="photos"
            :label="`Фото: ${story.title}`"
            ratio="4 / 3"
            sizes="(max-width: 1023px) 100vw, 56vw"
            eager
          />

          <Transition name="cliv-text" mode="out-in">
            <div :key="story.id" class="cliv__text">
              <p class="cliv__where">{{ story.publicLocationLabel }} · {{ story.region }}</p>
              <h3 :id="`${uid}-house`" class="cliv__name">{{ story.title }}</h3>

              <dl class="cliv__specs">
                <div>
                  <dt>Площадь</dt>
                  <dd>{{ formatHouseArea(story) }}</dd>
                </div>
                <div>
                  <dt>Этажность</dt>
                  <dd>{{ formatHouseFloors(story) }}</dd>
                </div>
                <div>
                  <dt>Технология</dt>
                  <dd>{{ technologyLabelOf(story) }}</dd>
                </div>
                <div v-if="story.completionYear">
                  <dt>Построен</dt>
                  <dd>{{ story.completionYear }}</dd>
                </div>
              </dl>

              <p class="cliv__history">{{ story.description }}</p>

              <figure v-if="review" class="cliv__quote">
                <blockquote>
                  <p>{{ review.text }}</p>
                </blockquote>
                <figcaption>
                  {{ review.authorDisplayName }}<template v-if="reviewYear">, {{ reviewYear }}</template>
                </figcaption>
              </figure>

              <div class="cliv__visit">
                <button
                  v-if="story.visitAvailable"
                  type="button"
                  class="cliv__cta"
                  @click="m.openVisit(story)"
                >
                  {{ CTA }} <span aria-hidden="true">→</span>
                </button>
                <p v-else class="cliv__unavailable">{{ COPY.visit.unavailable }}</p>
              </div>
            </div>
          </Transition>
        </article>
      </div>
    </div>

    <CompletedHouseVisitForm
      v-model:open="m.visitOpen.value"
      :house="m.visitHouse.value"
      :houses="m.houses.value"
      :demo="m.isDemo.value"
    />
  </section>
</template>

<style scoped>
.cliv {
  --bg: #f2efe8;
  --ink: #30382d;
  --wood: #8a6a45;
  --wood-soft: #e6dccb;
  --muted: rgb(48 56 45 / 0.62);
  --hair: rgb(48 56 45 / 0.14);
  --radius: clamp(16px, 0.6rem + 0.5vw, 24px);

  background: var(--bg);
  color: var(--ink);
  font-family: 'Manrope Variable', 'Manrope', var(--doma-font-sans);
}

.cliv__inner {
  display: grid;
  gap: clamp(2.5rem, 1.5rem + 3vw, 5rem);
  max-inline-size: var(--doma-max-width);
  margin-inline: auto;
  padding: clamp(5rem, 3rem + 6vw, 10rem) var(--doma-gutter);
}

/* ===== Шапка ===== */
.cliv__head {
  display: grid;
  gap: var(--doma-space-sm);
  max-inline-size: 52rem;
}

.cliv__eyebrow {
  margin: 0;
  color: var(--wood);
  font-size: var(--doma-fs-xs);
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.cliv__title {
  margin: 0;
  font-family: var(--doma-font-serif);
  font-size: clamp(2.4rem, 1.2rem + 3.6vw, 5.5rem);
  font-weight: 400;
  line-height: 1;
  letter-spacing: -0.03em;
}

.cliv__lead {
  max-inline-size: 36rem;
  margin: 0;
  color: var(--muted);
  font-size: var(--doma-fs-md);
  line-height: 1.55;
}

.cliv__demo {
  margin: 0;
  color: var(--wood);
  font-size: var(--doma-fs-xs);
}

/* ===== Сетка ===== */
.cliv__grid {
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  grid-template-areas:
    'story geo'
    'others others';
  gap: clamp(2.5rem, 1rem + 3vw, 4.5rem) clamp(2rem, 1rem + 3vw, 5rem);
  align-items: start;
}

.cliv__story {
  grid-area: story;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: clamp(1.75rem, 1rem + 1.5vw, 2.75rem);
}

.cliv__geo {
  grid-area: geo;
  grid-template-columns: minmax(0, 1fr);
  position: sticky;
  inset-block-start: 1.5rem;
  display: grid;
  gap: 1rem;
}

.cliv__others {
  grid-area: others;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1rem;
  min-inline-size: 0;
}

/* ===== История ===== */
.cliv__gallery :deep(.chg__frame) {
  border-radius: var(--radius);
  background: var(--wood-soft);
}

.cliv__gallery :deep(.chg__thumb) {
  border-radius: 10px;
}

.cliv__text {
  display: grid;
  gap: clamp(1.25rem, 0.9rem + 1vw, 2rem);
  max-inline-size: 44rem;
}

.cliv__where {
  margin: 0;
  color: var(--wood);
  font-size: var(--doma-fs-xs);
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.cliv__name {
  margin: -0.5rem 0 0;
  font-family: var(--doma-font-serif);
  font-size: clamp(1.9rem, 1.2rem + 1.8vw, 3.25rem);
  font-weight: 400;
  line-height: 1.05;
  letter-spacing: -0.02em;
}

.cliv__specs {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(8.5rem, 1fr));
  gap: 0;
  margin: 0;
  border-block: 1px solid var(--hair);
}

.cliv__specs > div {
  display: grid;
  gap: 0.3rem;
  padding: 1rem 1rem 1rem 0;
}

.cliv__specs dt {
  color: var(--muted);
  font-size: var(--doma-fs-xs);
}

.cliv__specs dd {
  margin: 0;
  font-size: var(--doma-fs-sm);
  font-weight: 700;
}

.cliv__history {
  margin: 0;
  font-size: var(--doma-fs-md);
  line-height: 1.65;
}

/* отзыв — редакционная цитата, без карточки и рейтинга */
.cliv__quote {
  position: relative;
  margin: clamp(0.5rem, 1vw, 1.5rem) 0;
  padding-inline-start: clamp(2.25rem, 1.5rem + 2vw, 3.5rem);
}

.cliv__quote::before {
  content: '«';
  position: absolute;
  inset-block-start: -0.35em;
  inset-inline-start: -0.05em;
  color: var(--wood);
  font-family: var(--doma-font-serif);
  font-size: clamp(4rem, 3rem + 3vw, 6.5rem);
  line-height: 1;
}

.cliv__quote blockquote {
  margin: 0;
}

.cliv__quote p {
  margin: 0;
  font-family: var(--doma-font-serif);
  font-size: clamp(1.3rem, 1rem + 0.9vw, 1.9rem);
  font-style: italic;
  line-height: 1.35;
  letter-spacing: -0.01em;
}

.cliv__quote figcaption {
  margin-block-start: 1rem;
  color: var(--muted);
  font-size: var(--doma-fs-sm);
  font-weight: 600;
}

.cliv__quote figcaption::before {
  content: '— ';
}

.cliv__visit {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1rem;
}

.cliv__cta {
  display: inline-flex;
  align-items: center;
  gap: 0.75rem;
  min-block-size: 56px;
  padding: 0 1.75rem;
  border: 0;
  border-radius: 999px;
  background: var(--ink);
  color: var(--bg);
  font: 700 var(--doma-fs-sm) / 1 inherit;
  cursor: pointer;
  transition: background-color 0.25s ease, transform 0.25s ease;
}

.cliv__cta:hover {
  background: #232a21;
  transform: translateY(-1px);
}

.cliv__cta span {
  transition: transform 0.25s ease;
}

.cliv__cta:hover span {
  transform: translateX(3px);
}

.cliv__unavailable {
  margin: 0;
  color: var(--muted);
  font-size: var(--doma-fs-sm);
}

/* ===== Карта ===== */
.cliv__filters :deep(.chf) {
  --chf-on-bg: var(--ink);
  --chf-accent: var(--wood);
}

.cliv__map {
  block-size: clamp(30rem, 24rem + 12vw, 46rem);
  overflow: hidden;
  border-radius: var(--radius);
  background: #e9e4d8;
  --chmap-bg: #e9e4d8;
}

.cliv__privacy {
  margin: 0;
  color: var(--muted);
  font-size: var(--doma-fs-xs);
}

/* ===== Лента других домов ===== */
.cliv__others-label {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.5rem 1.5rem;
  margin: 0;
  padding-block-start: 1.25rem;
  border-block-start: 1px solid var(--hair);
  font-size: var(--doma-fs-sm);
  font-weight: 700;
}

.cliv__legend {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--muted);
  font-size: var(--doma-fs-xs);
  font-weight: 500;
}

.cliv__dot {
  display: inline-block;
  flex: none;
  inline-size: 0.5rem;
  block-size: 0.5rem;
  border-radius: 50%;
  background: #68725b;
}

.cliv__strip {
  display: grid;
  grid-auto-columns: clamp(9.5rem, 7rem + 6vw, 13rem);
  grid-auto-flow: column;
  gap: clamp(0.75rem, 0.5rem + 0.6vw, 1.25rem);
  /* поля — место для обводки активного кадра */
  margin: 0 -0.4rem;
  padding: 0.4rem 0.4rem 1rem;
  overflow-x: auto;
  list-style: none;
  /* без этого Chrome учитывает ленту в ширине документа после появления секции */
  contain: paint;
  scroll-snap-type: x proximity;
  scrollbar-width: thin;
  overscroll-behavior-x: contain;
}

.cliv__strip > li {
  scroll-snap-align: start;
}

.cliv__thumb {
  display: grid;
  gap: 0.35rem;
  inline-size: 100%;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  text-align: start;
  cursor: pointer;
}

.cliv__thumb-pic {
  display: block;
  aspect-ratio: 4 / 3;
  margin-block-end: 0.35rem;
  overflow: hidden;
  border-radius: 14px;
  background: var(--wood-soft);
  outline: 2px solid transparent;
  outline-offset: 3px;
  transition: outline-color 0.3s ease, opacity 0.3s ease;
}

.cliv__thumb-pic :deep(img) {
  transition: transform 0.6s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.cliv__thumb:hover .cliv__thumb-pic :deep(img) {
  transform: scale(1.04);
}

.cliv__thumb.is-active .cliv__thumb-pic {
  outline-color: var(--ink);
}

.cliv__thumb:not(.is-active) .cliv__thumb-pic {
  opacity: 0.82;
}

.cliv__thumb:hover .cliv__thumb-pic {
  opacity: 1;
}

.cliv__thumb-name {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-size: var(--doma-fs-sm);
  font-weight: 700;
  line-height: 1.25;
}

.cliv__thumb-meta {
  color: var(--muted);
  font-size: var(--doma-fs-xs);
}

.cliv__thumb:focus-visible {
  outline: none;
}

.cliv__thumb:focus-visible .cliv__thumb-pic {
  outline-color: var(--wood);
}

.cliv__cta:focus-visible {
  outline: 2px solid var(--wood);
  outline-offset: 3px;
}

/* ===== Анимации ===== */
.cliv-text-enter-active,
.cliv-text-leave-active {
  transition:
    opacity 0.35s ease,
    transform 0.5s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.cliv-text-enter-from {
  opacity: 0;
  transform: translateY(10px);
}

.cliv-text-leave-to {
  opacity: 0;
}

.cliv.is-armed .cliv__reveal {
  opacity: 0;
  transform: translateY(1.75rem);
}

.cliv.is-armed.is-in .cliv__reveal {
  opacity: 1;
  transform: none;
  transition:
    opacity 0.9s ease,
    transform 1.1s cubic-bezier(0.2, 0.8, 0.2, 1);
  transition-delay: calc(var(--i, 0) * 0.14s);
}

/* ===== Мобильные: карта и переключатель — первыми ===== */
@media (max-width: 1023px) {
  .cliv__grid {
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas:
      'geo'
      'others'
      'story';
  }

  .cliv__geo {
    position: static;
  }

  .cliv__map {
    block-size: clamp(20rem, 60svh, 30rem);
  }

  .cliv__others-label {
    padding-block-start: 0;
    border: 0;
  }

  .cliv__strip {
    margin-inline: calc(var(--doma-gutter) * -1);
    padding-block-start: 0.4rem;
    padding-inline: var(--doma-gutter);
    scroll-padding-inline: var(--doma-gutter);
  }
}

@media (prefers-reduced-motion: reduce) {
  .cliv-text-enter-active,
  .cliv-text-leave-active,
  .cliv__cta,
  .cliv__cta span,
  .cliv__thumb-pic,
  .cliv__thumb-pic :deep(img) {
    transition: none;
  }

  .cliv.is-armed .cliv__reveal {
    opacity: 1 !important;
    transform: none !important;
    transition: none !important;
  }
}
</style>
