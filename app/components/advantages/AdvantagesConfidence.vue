<script setup lang="ts">
/**
 * Confidence — контрастный тёмный акцент внутри светлого лендинга.
 * Обычная секция, без закрепления и scroll-сцены.
 *
 * 1. Шапка «Ваш дом. Ваша уверенность».
 * 2. Главный акцент: «Сначала строим. Потом платите» + атмосферный кадр.
 * 3. Финансовая строка: три огромные цифры, тонкие полупрозрачные линии.
 * 4. Качество: компактная горизонтальная строка с линейной графикой;
 *    гарантийный срок — крупной типографикой.
 *
 * Движение: блоки раскрываются при входе в viewport, крупные строки
 * появляются по очереди, линии прорисовываются, кадр — мягкий параллакс
 * (rAF по scroll), линейная графика дорисовывается. Reduced motion — статично.
 */
import '@fontsource-variable/manrope'
import { computed, onBeforeUnmount, onMounted, reactive, ref, useId } from 'vue'
import type { Advantage, AdvantageView } from '~/types/advantage'
import { ADVANTAGES_CONFIDENCE_COPY as COPY } from '~/data/advantages'
import { formatValue, useAdvantages } from '~/composables/advantages/useAdvantages'
import RenderCrop from '~/components/advantages/RenderCrop.vue'
import AdvantageNotes from '~/components/advantages/AdvantageNotes.vue'
import AdvantageNoteRef from '~/components/advantages/AdvantageNoteRef.vue'

const props = defineProps<{ advantages?: readonly Advantage[] }>()
const titleId = `${useId()}-title`
const { byCategory, footnotes, noteId, refId } = useAdvantages(() => props.advantages)

const caption = (a: AdvantageView) => COPY.cards[a.id]?.caption ?? a.description ?? a.title

const finance = computed(() => byCategory('finance'))
const statementItems = computed(() => finance.value.filter((a) => !a.value))
const figures = computed(() => finance.value.filter((a) => a.value))
const quality = computed(() => byCategory('construction'))

/* ---------- Появление по блокам ---------- */
const root = ref<HTMLElement | null>(null)
const armed = ref(false)
const shown = reactive(new Set<string>())
let io: IntersectionObserver | null = null

/* ---------- Параллакс кадра ---------- */
const photo = ref<HTMLElement | null>(null)
let raf = 0

function updateParallax() {
  raf = 0
  const el = photo.value
  if (!el) return
  const r = el.getBoundingClientRect()
  const vh = window.innerHeight
  if (r.bottom < 0 || r.top > vh) return
  el.style.setProperty('--py', Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / vh)).toFixed(3))
}

const onScroll = () => {
  if (!raf) raf = requestAnimationFrame(updateParallax)
}

onMounted(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  updateParallax()
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll, { passive: true })

  if (!('IntersectionObserver' in window)) return
  io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return
        shown.add((e.target as HTMLElement).dataset.reveal!)
        io?.unobserve(e.target)
      }),
    { rootMargin: '0px 0px -15% 0px' },
  )
  root.value?.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
    // уже видимое при гидратации не прячем
    if (el.getBoundingClientRect().top < window.innerHeight * 0.85) shown.add(el.dataset.reveal!)
    else io!.observe(el)
  })
  armed.value = true
})

onBeforeUnmount(() => {
  io?.disconnect()
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onScroll)
  if (raf) cancelAnimationFrame(raf)
})

const rv = (id: string) => ({ 'is-shown': shown.has(id) })
</script>

<template>
  <section ref="root" class="ac" :class="{ 'is-armed': armed }" :aria-labelledby="titleId">
    <div class="ac__inner">
      <!-- ===== Шапка ===== -->
      <header class="ac__head" data-reveal="head" :class="rv('head')">
        <p class="ac__eyebrow">{{ COPY.eyebrow }}</p>
        <h2 :id="titleId" class="ac__title">
          <span v-for="(line, i) in COPY.title" :key="line" class="ac__line" :style="{ '--i': i }">
            <span class="ac__line-inner">{{ line }}</span>
          </span>
        </h2>
      </header>

      <!-- ===== Главный акцент: постоплата + кадр ===== -->
      <div class="ac__hero" data-reveal="hero" :class="rv('hero')">
        <span class="ac__rule ac__rule--top" aria-hidden="true" />
        <div v-for="a in statementItems" :key="a.id" class="ac__statement">
          <h3 class="ac__statement-text">
            <template v-if="a.id === 'postpay'">
              <span v-for="(line, i) in COPY.statement" :key="line" class="ac__line" :style="{ '--i': i + 1 }" aria-hidden="true">
                <span class="ac__line-inner">{{ line }}</span>
              </span>
              <span class="doma-sr-only">{{ COPY.statement.join(' ') }}</span>
            </template>
            <span v-else class="ac__line"><span class="ac__line-inner">{{ a.title }}</span></span>
            <AdvantageNoteRef :item="a" :href="noteId(a)" :ref-id="refId(a)" />
          </h3>
          <p class="ac__statement-caption ac__fade">{{ caption(a) }}</p>
        </div>

        <div ref="photo" class="ac__photo">
          <RenderCrop class="ac__photo-frame" :crop="COPY.photo" :vw="44" />
        </div>
      </div>

      <!-- ===== Финансовая строка ===== -->
      <ul v-if="figures.length" class="ac__figures" data-reveal="figures" :class="rv('figures')" :data-count="figures.length">
        <li v-for="(a, i) in figures" :key="a.id" class="ac__figure" :style="{ '--i': i }">
          <span class="ac__rule ac__rule--v" aria-hidden="true" />
          <p class="ac__figure-num" aria-hidden="true">
            <span class="ac__line"><span class="ac__line-inner">{{ a.value }}<small>{{ a.unit }}</small></span></span>
          </p>
          <p class="ac__figure-caption ac__fade">
            <span aria-hidden="true">{{ caption(a) }}</span>
            <span class="doma-sr-only">{{ caption(a) }} — {{ formatValue(a) }}</span>
            <AdvantageNoteRef :item="a" :href="noteId(a)" :ref-id="refId(a)" />
          </p>
        </li>
      </ul>

      <!-- ===== Качество: компактная строка ===== -->
      <ul v-if="quality.length" class="ac__quality" data-reveal="quality" :class="rv('quality')">
        <li
          v-for="(a, i) in quality"
          :key="a.id"
          class="ac__q"
          :class="a.value ? 'is-figure' : 'is-text'"
          :style="{ '--i': i }"
        >
          <span class="ac__rule ac__rule--top" aria-hidden="true" />

          <!-- гарантия: срок крупной типографикой -->
          <p v-if="a.value" class="ac__q-value" aria-hidden="true">
            {{ a.value }}<small>{{ a.unit }}</small>
          </p>
          <!-- остальное: минималистичная линейная графика -->
          <svg v-else class="ac__q-art" viewBox="0 0 64 48" aria-hidden="true">
            <template v-if="a.icon === 'documents'">
              <path d="M6 6h40l12 12v24H6z" />
              <path d="M46 6v12h12" />
              <path d="M6 28h22v14M28 28V18h18" />
            </template>
            <template v-else-if="a.icon === 'materials'">
              <path d="M4 12h56M4 24h56M4 36h56" />
              <path d="M18 12c4 3 4 9 0 12M42 24c-4 3-4 9 0 12M30 36c3 2 3 5 0 8" />
            </template>
            <template v-else>
              <path d="M4 40 32 8l28 32z" />
            </template>
          </svg>

          <p class="ac__q-caption ac__fade">
            <span aria-hidden="true">{{ caption(a) }}</span>
            <span class="doma-sr-only">{{ a.value ? `${a.title} — ${formatValue(a)}` : a.title }}</span>
            <AdvantageNoteRef :item="a" :href="noteId(a)" :ref-id="refId(a)" />
          </p>
        </li>
      </ul>

      <AdvantageNotes class="ac__notes" :notes="footnotes" />
    </div>
  </section>
</template>

<style scoped>
.ac {
  --bg: #30382d;
  --bg-deep: #283024;
  --ink: #f5f3ee;
  --muted: rgb(245 243 238 / 0.62);
  --hair: rgb(245 243 238 / 0.18);
  --wood: #c9a77c;
  --ease: cubic-bezier(0.65, 0, 0.35, 1);
  --gap: clamp(1rem, 0.4rem + 2vw, 3rem);

  background: var(--bg);
  color: var(--ink);
  font-family: 'Manrope Variable', 'Manrope', var(--doma-font-sans);
}

.ac__inner {
  max-inline-size: var(--doma-max-width);
  margin-inline: auto;
  padding: var(--doma-space-xl) var(--doma-gutter);
}

/* ===== Общие ===== */
.ac__rule {
  position: absolute;
  background: var(--hair);
  pointer-events: none;
}

.ac__rule--top {
  inset-block-start: 0;
  inset-inline: 0;
  block-size: 1px;
  transform-origin: left;
}

.ac__rule--v {
  inset-block: 0;
  inset-inline-start: 0;
  inline-size: 1px;
  transform-origin: top;
}

/* строка, проявляющаяся из-под маски */
.ac__line {
  display: block;
  overflow: hidden;
  padding-block-end: 0.08em;
  margin-block-end: -0.08em;
}

.ac__line-inner {
  display: inline-block;
}

/* ===== Шапка ===== */
.ac__head {
  display: grid;
  gap: var(--doma-space-sm);
  margin-block-end: var(--doma-space-xl);
}

.ac__eyebrow {
  margin: 0;
  color: var(--wood);
  font-size: var(--doma-fs-xs);
  font-weight: 600;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.ac__title {
  margin: 0;
  font-size: clamp(2.4rem, 1rem + 4.4vw, 7rem);
  font-weight: 600;
  line-height: 0.95;
  letter-spacing: -0.05em;
}

.ac__title .ac__line + .ac__line {
  color: var(--muted);
}

/* ===== Главный акцент ===== */
.ac__hero {
  position: relative;
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: var(--gap);
  align-items: end;
  padding-block: var(--doma-space-lg);
}

.ac__statement {
  grid-column: 1 / 7;
  display: grid;
  gap: var(--doma-space-md);
  align-self: center;
}

.ac__statement-text {
  margin: 0;
  font-size: clamp(2.8rem, 0.8rem + 5.8vw, 9.5rem);
  font-weight: 700;
  line-height: 0.92;
  letter-spacing: -0.06em;
}

.ac__statement-text .ac__line:nth-child(2) {
  color: var(--wood);
}

.ac__statement-caption {
  margin: 0;
  color: var(--muted);
  font-size: var(--doma-fs-lg);
  letter-spacing: -0.01em;
}

.ac__photo {
  grid-column: 7 / 13;
}

.ac__photo-frame {
  --parallax: 1.5%;

  border-radius: 4px;
  background: var(--bg-deep);
}

.ac__photo-frame :deep(.rc__frame) {
  transition: scale 1.4s var(--doma-ease-out);
}

@media (hover: hover) {
  .ac__photo:hover .ac__photo-frame :deep(.rc__frame) {
    scale: 1.025;
  }
}

/* ===== Финансовая строка ===== */
.ac__figures {
  position: relative;
  display: grid;
  grid-template-columns: repeat(var(--cols, 3), minmax(0, 1fr));
  margin: 0;
  padding: 0;
  list-style: none;
  border-block: 1px solid var(--hair);
}

.ac__figures[data-count='1'] { --cols: 1; }
.ac__figures[data-count='2'] { --cols: 2; }
.ac__figures[data-count='4'] { --cols: 4; }

.ac__figure {
  position: relative;
  display: grid;
  gap: var(--doma-space-sm);
  padding: var(--doma-space-lg) var(--gap);
}

.ac__figure:first-child {
  padding-inline-start: 0;
}

.ac__figure:first-child .ac__rule--v {
  display: none;
}

.ac__figure-num {
  margin: 0;
  font-size: clamp(5rem, 1rem + 11vw, 13rem);
  font-weight: 300;
  line-height: 0.8;
  letter-spacing: -0.08em;
  white-space: nowrap;
}

.ac__figure-num small {
  margin-inline-start: 0.04em;
  color: var(--wood);
  font-size: 0.42em;
  font-weight: 400;
  letter-spacing: -0.03em;
}

.ac__figure-caption {
  margin: 0;
  font-size: var(--doma-fs-md);
  font-weight: 500;
}

/* ===== Качество ===== */
.ac__quality {
  display: grid;
  grid-template-columns: minmax(0, 3fr) minmax(0, 4fr) minmax(0, 3fr);
  gap: var(--gap);
  margin: var(--doma-space-lg) 0 0;
  padding: 0;
  list-style: none;
}

.ac__q {
  position: relative;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: end;
  column-gap: 1.25rem;
  padding-block-start: var(--doma-space-md);
}

.ac__q-art {
  inline-size: clamp(2.75rem, 2rem + 1.5vw, 4rem);
  block-size: auto;
  fill: none;
  stroke: var(--wood);
  stroke-width: 1.2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.ac__q-art path {
  stroke-dasharray: 200;
  stroke-dashoffset: 0;
}

.ac__q-value {
  margin: 0;
  font-size: clamp(4rem, 1.5rem + 6vw, 9rem);
  font-weight: 600;
  line-height: 0.78;
  letter-spacing: -0.07em;
  white-space: nowrap;
}

.ac__q-value small {
  margin-inline-start: 0.06em;
  color: var(--wood);
  font-size: 0.36em;
  font-weight: 500;
  letter-spacing: -0.03em;
}

.ac__q-caption {
  margin: 0;
  max-inline-size: 18ch;
  font-size: var(--doma-fs-md);
  font-weight: 500;
  line-height: 1.3;
}

.ac__q.is-figure .ac__q-caption {
  padding-block-end: 0.3em;
  font-size: var(--doma-fs-lg);
  font-weight: 600;
}

@media (hover: hover) {
  .ac__q-art {
    transition: transform 0.6s var(--doma-ease-out);
  }

  .ac__q:hover .ac__q-art {
    transform: translateY(-3px);
  }
}

.ac__notes {
  margin-block-start: var(--doma-space-lg);
  padding-block-start: var(--doma-space-sm);
  border-block-start: 1px solid var(--hair);
}

/* ===== Планшет ===== */
@media (max-width: 1023px) {
  .ac__statement {
    grid-column: 1 / -1;
  }

  .ac__photo {
    grid-column: 1 / -1;
  }

  .ac__quality {
    grid-template-columns: 1fr 1fr;
  }

  .ac__q.is-figure {
    grid-column: 1 / -1;
    order: -1;
  }
}

/* ===== Мобильные ===== */
@media (max-width: 679px) {
  .ac__figures {
    grid-template-columns: 1fr;
  }

  .ac__figure,
  .ac__figure:first-child {
    grid-template-columns: minmax(0, 11fr) minmax(0, 9fr);
    align-items: end;
    gap: 1.25rem;
    padding: var(--doma-space-md) 0;
  }

  .ac__figure + .ac__figure {
    border-block-start: 1px solid var(--hair);
  }

  .ac__rule--v {
    display: none;
  }

  .ac__figure-num {
    font-size: clamp(4.5rem, 27vw, 8rem);
  }

  .ac__figure-caption {
    padding-block-end: 0.3em;
    font-size: var(--doma-fs-sm);
  }

  .ac__quality {
    grid-template-columns: 1fr;
  }
}

/* ===== Появление ===== */
.ac.is-armed [data-reveal]:not(.is-shown) {
  opacity: 0;
}

.ac.is-armed [data-reveal].is-shown {
  opacity: 1;
  transition: opacity 0.8s ease;
}

/* крупные строки — по очереди из-под маски */
.ac.is-armed [data-reveal]:not(.is-shown) .ac__line-inner {
  transform: translateY(105%);
}

.ac.is-armed [data-reveal].is-shown .ac__line-inner {
  transition: transform 1.1s var(--doma-ease-out) calc(0.1s + var(--i, 0) * 0.14s);
}

/* линии прорисовываются */
.ac.is-armed [data-reveal]:not(.is-shown) .ac__rule--top {
  transform: scaleX(0);
}

.ac.is-armed [data-reveal]:not(.is-shown) .ac__rule--v {
  transform: scaleY(0);
}

.ac.is-armed [data-reveal].is-shown .ac__rule {
  transition: transform 1.2s var(--ease) calc(var(--i, 0) * 0.12s);
}

/* подписи — следом */
.ac.is-armed [data-reveal]:not(.is-shown) .ac__fade {
  opacity: 0;
  transform: translateY(0.5rem);
}

.ac.is-armed [data-reveal].is-shown .ac__fade {
  transition:
    opacity 0.7s ease calc(0.5s + var(--i, 0) * 0.14s),
    transform 0.8s var(--doma-ease-out) calc(0.5s + var(--i, 0) * 0.14s);
}

/* кадр — мягкая маска */
.ac.is-armed .ac__hero:not(.is-shown) .ac__photo {
  clip-path: inset(8% 0 8% 0);
  opacity: 0;
}

.ac.is-armed .ac__hero.is-shown .ac__photo {
  clip-path: inset(0 0 0 0);
  opacity: 1;
  transition:
    clip-path 1.4s var(--ease) 0.2s,
    opacity 1s ease 0.2s;
}

/* линейная графика дорисовывается */
.ac.is-armed .ac__quality:not(.is-shown) .ac__q-art path {
  stroke-dashoffset: 200;
}

.ac.is-armed .ac__quality.is-shown .ac__q-art path {
  transition: stroke-dashoffset 1.6s var(--ease) calc(0.3s + var(--i, 0) * 0.15s);
}

@media (prefers-reduced-motion: reduce) {
  .ac.is-armed [data-reveal],
  .ac.is-armed [data-reveal] :is(.ac__line-inner, .ac__rule, .ac__fade, .ac__photo, .ac__q-art path) {
    opacity: 1 !important;
    transform: none !important;
    clip-path: none !important;
    stroke-dashoffset: 0 !important;
    transition: none !important;
  }

  .ac__photo-frame :deep(.rc__frame) {
    transition: none;
  }
}
</style>
