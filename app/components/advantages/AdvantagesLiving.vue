<script setup lang="ts">
/**
 * Living Values — спокойная подача в языке HeroLiving: кремовый фон,
 * тёмная оливковая типографика, дерево, мягкие скругления, много воздуха.
 *
 * Часть 01 «Строить проще» — светлый тёплый контейнер: слева заголовок
 * части и постоплата, справа атмосферный кадр дома; ниже — ряд из трёх
 * крупных цифр 0% / 6% / 2%, разделённых тонкими линиями.
 * Часть 02 «Строить с уверенностью» — асимметричная композиция
 * «кадр + текст» для документации, материалов и гарантии.
 * Мобильные — последовательная история: кадр, цифры, текст.
 *
 * Движение: мягкое появление блоков, раскрытие текста, деликатный
 * параллакс кадров (rAF по scroll) и лёгкое увеличение при наведении.
 * Reduced motion — всё статично.
 */
import '@fontsource-variable/manrope'
import { computed, onBeforeUnmount, onMounted, reactive, ref, useId } from 'vue'
import type { Advantage, AdvantageView } from '~/types/advantage'
import { ADVANTAGES_LIVING_COPY as COPY } from '~/data/advantages'
import { formatValue, useAdvantages } from '~/composables/advantages/useAdvantages'
import RenderCrop from '~/components/advantages/RenderCrop.vue'
import AdvantageNotes from '~/components/advantages/AdvantageNotes.vue'
import AdvantageNoteRef from '~/components/advantages/AdvantageNoteRef.vue'

const props = defineProps<{ advantages?: readonly Advantage[] }>()
const titleId = `${useId()}-title`
const { byCategory, footnotes, noteId, refId } = useAdvantages(() => props.advantages)

const caption = (a: AdvantageView) => COPY.cards[a.id]?.caption ?? a.description ?? a.title

const finance = computed(() => byCategory('finance'))
const financeText = computed(() => finance.value.filter((a) => !a.value))
const financeFigures = computed(() => finance.value.filter((a) => a.value))

/** Часть 02: слоты композиции по типу — с числом (гарантия) идёт последним, крупным текстом. */
const construction = computed(() => {
  const list = byCategory('construction')
  const ordered = [...list.filter((a) => !a.value), ...list.filter((a) => a.value)]
  return ordered.map((a, i) => ({ ...a, slot: i < 3 ? i + 1 : 0, media: COPY.media[a.id] }))
})

/* ---------- Появление блоков ---------- */
const root = ref<HTMLElement | null>(null)
const armed = ref(false)
const shown = reactive(new Set<string>())
let io: IntersectionObserver | null = null

/* ---------- Параллакс кадров ---------- */
let raf = 0
let frames: HTMLElement[] = []

function updateParallax() {
  raf = 0
  const vh = window.innerHeight
  for (const el of frames) {
    const r = el.getBoundingClientRect()
    if (r.bottom < -100 || r.top > vh + 100) continue
    const p = Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / vh))
    el.style.setProperty('--py', p.toFixed(3))
  }
}

const onScroll = () => {
  if (!raf) raf = requestAnimationFrame(updateParallax)
}

onMounted(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  frames = [...(root.value?.querySelectorAll<HTMLElement>('[data-parallax]') ?? [])]
  if (frames.length) {
    updateParallax()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
  }

  if (!('IntersectionObserver' in window)) return
  io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return
        shown.add((e.target as HTMLElement).dataset.reveal!)
        io?.unobserve(e.target)
      }),
    { rootMargin: '0px 0px -12% 0px' },
  )
  root.value?.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
    // то, что уже на экране при гидратации, не прячем
    if (el.getBoundingClientRect().top < window.innerHeight * 0.88) shown.add(el.dataset.reveal!)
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
  <section ref="root" class="al" :class="{ 'is-armed': armed }" :aria-labelledby="titleId">
    <div class="al__inner">
      <!-- ===== Шапка ===== -->
      <header class="al__head" data-reveal="head" :class="rv('head')">
        <p class="al__eyebrow">{{ COPY.eyebrow }}</p>
        <h2 :id="titleId" class="al__title">{{ COPY.title }}</h2>
        <p class="al__lead">{{ COPY.lead }}</p>
      </header>

      <!-- ===== 01 — Строить проще ===== -->
      <section v-if="finance.length" class="al__simple" :aria-labelledby="`${titleId}-01`">
        <div class="al__simple-top">
          <div class="al__simple-text" data-reveal="simple-text" :class="rv('simple-text')">
            <p class="al__part-num" aria-hidden="true">{{ COPY.parts.finance.num }}</p>
            <h3 :id="`${titleId}-01`" class="al__part-title">{{ COPY.parts.finance.title }}</h3>

            <div v-for="a in financeText" :key="a.id" class="al__postpay">
              <p class="al__postpay-title">
                {{ a.title }}<AdvantageNoteRef :item="a" :href="noteId(a)" :ref-id="refId(a)" />
              </p>
              <p class="al__postpay-caption">{{ caption(a) }}</p>
            </div>
          </div>

          <div class="al__simple-photo" data-reveal="simple-photo" :class="rv('simple-photo')">
            <RenderCrop class="al__media al__media--sky" :crop="COPY.financePhoto" :vw="38" data-parallax />
          </div>
        </div>

        <ul v-if="financeFigures.length" class="al__figures" data-reveal="figures" :class="rv('figures')">
          <li v-for="(a, i) in financeFigures" :key="a.id" class="al__figure" :style="{ '--i': i }">
            <p class="al__figure-num" aria-hidden="true">
              {{ a.value }}<span>{{ a.unit }}</span>
            </p>
            <p class="al__figure-caption">
              <span aria-hidden="true">{{ caption(a) }}</span>
              <span class="doma-sr-only">{{ caption(a) }} — {{ formatValue(a) }}</span>
              <AdvantageNoteRef :item="a" :href="noteId(a)" :ref-id="refId(a)" />
            </p>
          </li>
        </ul>
      </section>

      <!-- ===== 02 — Строить с уверенностью ===== -->
      <section v-if="construction.length" class="al__sure" :aria-labelledby="`${titleId}-02`">
        <header class="al__sure-head" data-reveal="sure-head" :class="rv('sure-head')">
          <p class="al__part-num" aria-hidden="true">{{ COPY.parts.construction.num }}</p>
          <h3 :id="`${titleId}-02`" class="al__part-title">{{ COPY.parts.construction.title }}</h3>
        </header>

        <ul class="al__story">
          <li
            v-for="a in construction"
            :key="a.id"
            class="al__story-item"
            :class="[a.slot ? `al__story-item--${a.slot}` : 'al__story-item--extra', rv(a.id)]"
            :data-reveal="a.id"
          >
            <RenderCrop
              v-if="a.media"
              class="al__media"
              :class="{ 'al__media--paper': a.media.w >= 1 }"
              :crop="a.media"
              :vw="a.slot === 1 ? 52 : 28"
              data-parallax
            />
            <div class="al__story-text">
              <p v-if="a.value" class="al__story-value" aria-hidden="true">{{ formatValue(a) }}</p>
              <p class="al__story-title">
                <span aria-hidden="true">{{ caption(a) }}</span>
                <span class="doma-sr-only">{{ a.value ? `${a.title} — ${formatValue(a)}` : a.title }}</span>
                <AdvantageNoteRef :item="a" :href="noteId(a)" :ref-id="refId(a)" />
              </p>
            </div>
          </li>
        </ul>
      </section>

      <AdvantageNotes class="al__notes" :notes="footnotes" />
    </div>
  </section>
</template>

<style scoped>
.al {
  --bg: #f2efe8;
  --ink: #30382d;
  --muted: rgb(48 56 45 / 0.62);
  --hair: rgb(48 56 45 / 0.16);
  --warm: #e8e1d3;
  --wood: #d8c8ad;
  --sky: #e3dccd;
  --paper: #ebe5d9;
  --radius: clamp(16px, 0.8rem + 0.5vw, 24px);
  --gap: clamp(1rem, 0.4rem + 2vw, 3rem);

  background: var(--bg);
  color: var(--ink);
  font-family: 'Manrope Variable', 'Manrope', var(--doma-font-sans);
}

.al__inner {
  max-inline-size: var(--doma-max-width);
  margin-inline: auto;
  padding: var(--doma-space-xl) var(--doma-gutter);
}

/* ===== Шапка ===== */
.al__head {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: var(--doma-space-sm) var(--gap);
  align-items: end;
  margin-block-end: var(--doma-space-xl);
}

.al__eyebrow {
  grid-column: 1 / -1;
  margin: 0;
  color: #5d6b4f;
  font-size: var(--doma-fs-sm);
  font-weight: 600;
}

.al__title {
  grid-column: 1 / 8;
  margin: 0;
  font-size: clamp(2.2rem, 1rem + 3.6vw, 6rem);
  font-weight: 600;
  line-height: 1;
  letter-spacing: -0.045em;
  text-wrap: balance;
}

.al__lead {
  grid-column: 9 / -1;
  max-inline-size: 34ch;
  margin: 0;
  color: var(--muted);
  font-size: var(--doma-fs-md);
  line-height: 1.55;
}

@media (max-width: 1023px) {
  .al__title,
  .al__lead {
    grid-column: 1 / -1;
  }
}

/* ===== Части: номер и заголовок ===== */
.al__part-num {
  margin: 0;
  color: #5d6b4f;
  font-size: var(--doma-fs-sm);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.al__part-title {
  margin: 0.4rem 0 0;
  font-size: var(--doma-fs-xl);
  font-weight: 600;
  line-height: 1.02;
  letter-spacing: -0.04em;
}

/* ===== Кадры ===== */
.al__media {
  /* сдвиг в % от полного кадра: мал, чтобы не выходить за область crop */
  --parallax: 1.2%;

  border-radius: var(--radius);
  background: var(--warm);
}

/* у вырезанного рендера верх кадра прозрачен — тёплое «небо» */
.al__media--sky {
  background: var(--sky);
}

/* лист проекта целиком на бумаге */
.al__media--paper {
  --parallax: 0%;

  background: var(--paper);
}

@media (hover: hover) {
  .al__media:hover :deep(.rc__frame) {
    scale: 1.03;
  }
}

/* ===== 01 — Строить проще ===== */
.al__simple {
  padding: clamp(1.25rem, 0.4rem + 3.2vw, 4.5rem);
  border-radius: var(--radius);
  background: var(--warm);
}

.al__simple-top {
  display: grid;
  grid-template-columns: minmax(0, 6fr) minmax(0, 5fr);
  gap: var(--gap);
  align-items: stretch;
}

.al__simple-text {
  display: flex;
  flex-direction: column;
  gap: var(--doma-space-sm);
}

.al__postpay {
  margin-block-start: auto;
  padding-block-start: var(--doma-space-lg);
}

.al__postpay-title {
  margin: 0;
  font-size: clamp(2.6rem, 1rem + 4.6vw, 7rem);
  font-weight: 600;
  line-height: 0.95;
  letter-spacing: -0.05em;
}

.al__postpay-caption {
  margin: 0.7rem 0 0;
  color: var(--muted);
  font-size: var(--doma-fs-lg);
  letter-spacing: -0.01em;
}

.al__simple-photo .al__media {
  background: var(--sky);
}

/* три цифры */
.al__figures {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin: var(--doma-space-lg) 0 0;
  padding: 0;
  list-style: none;
  border-block-start: 1px solid var(--hair);
}

.al__figure {
  display: grid;
  align-content: start;
  gap: 0.75rem;
  padding: var(--doma-space-md) var(--gap) 0;
}

.al__figure:first-child {
  padding-inline-start: 0;
}

.al__figure + .al__figure {
  border-inline-start: 1px solid var(--hair);
}

.al__figure-num {
  margin: 0;
  font-size: clamp(4.5rem, 1.5rem + 7vw, 10.5rem);
  font-weight: 600;
  line-height: 0.82;
  letter-spacing: -0.07em;
  white-space: nowrap;
}

.al__figure-num span {
  margin-inline-start: 0.02em;
  color: #6e5a3f;
  font-size: 0.5em;
  font-weight: 500;
  letter-spacing: -0.03em;
}

.al__figure-caption {
  margin: 0;
  font-size: var(--doma-fs-md);
  font-weight: 500;
  line-height: 1.3;
}

/* ===== 02 — Строить с уверенностью ===== */
.al__sure {
  margin-block-start: var(--doma-space-xl);
}

.al__sure-head {
  margin-block-end: var(--doma-space-lg);
}

.al__story {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: var(--doma-space-lg) var(--gap);
  margin: 0;
  padding: 0;
  list-style: none;
}

.al__story-item {
  display: grid;
  align-content: start;
  gap: var(--doma-space-sm);
}

/* документация — крупный кадр слева */
.al__story-item--1 {
  grid-column: 1 / 8;
}

/* материалы — вертикальный кадр справа, ниже */
.al__story-item--2 {
  grid-column: 9 / 13;
  margin-block-start: var(--doma-space-xl);
}

/* гарантия — кадр по центру, крупная цифра рядом */
.al__story-item--3 {
  grid-column: 3 / 11;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  align-items: end;
  column-gap: var(--gap);
  margin-block-start: calc(-1 * var(--doma-space-lg));
}

.al__story-item--extra {
  grid-column: span 6;
}

.al__story-text {
  display: grid;
  gap: 0.4rem;
}

.al__story-title {
  margin: 0;
  max-inline-size: 20ch;
  font-size: var(--doma-fs-lg);
  font-weight: 600;
  line-height: 1.2;
  letter-spacing: -0.02em;
  text-wrap: balance;
}

.al__story-value {
  margin: 0;
  font-size: clamp(4rem, 1.5rem + 6vw, 9rem);
  font-weight: 600;
  line-height: 0.85;
  letter-spacing: -0.06em;
  white-space: nowrap;
}

.al__notes {
  margin-block-start: var(--doma-space-xl);
}

/* ===== Планшет ===== */
@media (max-width: 1023px) {
  .al__simple-top {
    grid-template-columns: 1fr 1fr;
  }

  .al__story-item--1 {
    grid-column: 1 / -1;
  }

  .al__story-item--2 {
    grid-column: 1 / 7;
    margin-block-start: 0;
  }

  .al__story-item--3 {
    grid-column: 7 / -1;
    grid-template-columns: 1fr;
    margin-block-start: var(--doma-space-xl);
  }
}

/* ===== Мобильные: последовательная история ===== */
@media (max-width: 679px) {
  .al__simple-top {
    grid-template-columns: 1fr;
  }

  /* кадр раньше текста: история начинается с дома */
  .al__simple-photo {
    order: -1;
  }

  .al__postpay {
    padding-block-start: var(--doma-space-sm);
  }

  .al__figures {
    grid-template-columns: 1fr;
  }

  .al__figure,
  .al__figure:first-child {
    grid-template-columns: auto 1fr;
    align-items: end;
    gap: 1.25rem;
    padding: var(--doma-space-md) 0;
  }

  .al__figure + .al__figure {
    border-inline-start: 0;
    border-block-start: 1px solid var(--hair);
  }

  .al__figure-num {
    font-size: clamp(4rem, 22vw, 6.5rem);
  }

  .al__figure-caption {
    padding-block-end: 0.25em;
  }

  .al__story-item--1,
  .al__story-item--2,
  .al__story-item--3,
  .al__story-item--extra {
    grid-column: 1 / -1;
    grid-template-columns: 1fr;
    margin-block-start: 0;
  }
}

/* ===== Появление ===== */
.al.is-armed [data-reveal]:not(.is-shown) {
  opacity: 0;
  transform: translateY(2rem);
}

.al.is-armed [data-reveal].is-shown {
  opacity: 1;
  transform: none;
  transition:
    opacity 1s var(--doma-ease-out),
    transform 1.2s var(--doma-ease-out);
}

/* текст раскрывается мягко, сверху вниз */
.al.is-armed :is(.al__simple-text, .al__story-text, .al__sure-head) {
  clip-path: inset(0 0 0 0);
}

.al.is-armed [data-reveal]:not(.is-shown) :is(.al__story-text),
.al.is-armed .al__simple-text:not(.is-shown),
.al.is-armed .al__sure-head:not(.is-shown) {
  clip-path: inset(0 0 100% 0);
}

.al.is-armed [data-reveal].is-shown :is(.al__story-text),
.al.is-armed .al__simple-text.is-shown,
.al.is-armed .al__sure-head.is-shown {
  transition:
    clip-path 1.2s var(--doma-ease-in-out) 0.15s,
    opacity 1s var(--doma-ease-out),
    transform 1.2s var(--doma-ease-out);
}

/* цифры — по очереди */
.al.is-armed .al__figures:not(.is-shown) .al__figure {
  opacity: 0;
  transform: translateY(1rem);
}

.al.is-armed .al__figures.is-shown .al__figure {
  transition:
    opacity 0.9s var(--doma-ease-out) calc(var(--i) * 0.15s),
    transform 1s var(--doma-ease-out) calc(var(--i) * 0.15s);
}

@media (prefers-reduced-motion: reduce) {
  .al.is-armed [data-reveal],
  .al.is-armed [data-reveal] *,
  .al.is-armed .al__figure {
    opacity: 1 !important;
    transform: none !important;
    clip-path: none !important;
    transition: none !important;
  }

  .al__media :deep(.rc__frame) {
    transition: none;
  }
}
</style>
