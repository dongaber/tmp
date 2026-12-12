<script setup lang="ts">
/**
 * Monumental Numbers — преимущества как архитектурный плакат в языке
 * HeroMonumental. Без карточек, иконок и теней: шрифт, модульная сетка
 * на 12 колонок и волосяные линии.
 *
 * 1. Финансы — три колонки с огромными цифрами (≈100–180px на desktop),
 *    разделённые тонкими вертикальными линиями.
 * 2. Постоплата — отдельная строка-заявление на всю ширину.
 * 3. Качество — асимметричная редакционная сетка: «5 лет» крупно,
 *    «По проекту» и «Премиальные» — в другом масштабе со смещением.
 *
 * Движение (по входу каждого уровня в viewport): секция проявляется,
 * линии прорисовываются, цифры раскрываются clip-path, подписи
 * появляются по очереди. Числа не анимируются. Reduced motion — статично.
 */
import '@fontsource-variable/manrope'
import { computed, onBeforeUnmount, onMounted, reactive, ref, useId } from 'vue'
import type { Advantage, AdvantageView } from '~/types/advantage'
import { ADVANTAGES_MONUMENTAL_COPY as COPY } from '~/data/advantages'
import { formatValue, useAdvantages } from '~/composables/advantages/useAdvantages'
import AdvantageNotes from '~/components/advantages/AdvantageNotes.vue'
import AdvantageNoteRef from '~/components/advantages/AdvantageNoteRef.vue'

const props = defineProps<{ advantages?: readonly Advantage[] }>()
const titleId = `${useId()}-title`
const { byCategory, footnotes, noteId, refId } = useAdvantages(() => props.advantages)

const copyOf = (a: AdvantageView) => COPY.cards[a.id] ?? {}
const caption = (a: AdvantageView) => copyOf(a).caption ?? a.description ?? a.title

/** Уровень 1 — финансовые условия с числом. */
const figures = computed(() => byCategory('finance').filter((a) => a.value))
/** Уровень 2 — финансовые условия без числа (постоплата). */
const statements = computed(() => byCategory('finance').filter((a) => !a.value))
/**
 * Уровень 3 — качество строительства. Слоты задаются типом пункта, а не
 * позицией в данных: условие с числом — крупный слот слева, слова —
 * средний и малый масштаб справа. Порядок DOM совпадает с визуальным.
 */
const quality = computed(() => {
  const list = byCategory('construction')
  const ordered = [...list.filter((a) => a.value), ...list.filter((a) => !a.value)]
  return ordered.map((a, i) => ({ ...a, slot: i < 3 ? i + 1 : 0 }))
})

/** Озвучивание: вся фраза целиком, без разбиения на визуальные части. */
const spoken = (a: AdvantageView) => {
  const c = caption(a)
  return a.value ? `${c} — ${formatValue(a)}` : `${a.title}. ${c === a.title ? '' : c}`.trim()
}

/* ---------- Появление по уровням ---------- */
const root = ref<HTMLElement | null>(null)
const armed = ref(false)
const shown = reactive(new Set<string>())
let io: IntersectionObserver | null = null

onMounted(() => {
  const blocks = root.value?.querySelectorAll<HTMLElement>('[data-level]')
  if (!blocks?.length || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  if (!('IntersectionObserver' in window)) return
  io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return
        shown.add((e.target as HTMLElement).dataset.level!)
        io?.unobserve(e.target)
      }),
    { rootMargin: '0px 0px -15% 0px' },
  )
  blocks.forEach((b) => {
    // уровень, видимый уже при гидратации, не прячем
    if (b.getBoundingClientRect().top < window.innerHeight * 0.85) shown.add(b.dataset.level!)
    else io!.observe(b)
  })
  armed.value = true
})

onBeforeUnmount(() => io?.disconnect())

const levelClass = (id: string) => ({ 'is-shown': shown.has(id) })
</script>

<template>
  <section ref="root" class="am" :class="{ 'is-armed': armed }" :aria-labelledby="titleId">
    <div class="am__inner">
      <!-- ===== Шапка ===== -->
      <header class="am__head" data-level="head" :class="levelClass('head')">
        <p class="am__eyebrow am__fade">{{ COPY.eyebrow }}</p>
        <h2 :id="titleId" class="am__title am__fade">{{ COPY.title }}</h2>
      </header>

      <!-- ===== 1. Финансы: три колонки цифр ===== -->
      <ul
        v-if="figures.length"
        class="am__figures"
        :data-count="figures.length"
        data-level="figures"
        :class="levelClass('figures')"
      >
        <li v-for="(a, i) in figures" :key="a.id" class="am__col" :style="{ '--i': i }">
          <span class="am__rule am__rule--v" aria-hidden="true" />
          <p class="am__big" aria-hidden="true">
            <span class="am__clip">{{ a.value }}<span class="am__unit">{{ a.unit }}</span></span>
          </p>
          <h3 class="am__caption am__fade">
            <span aria-hidden="true">{{ caption(a) }}</span>
            <span class="doma-sr-only">{{ spoken(a) }}</span>
            <AdvantageNoteRef :item="a" :href="noteId(a)" :ref-id="refId(a)" />
          </h3>
        </li>
      </ul>

      <!-- ===== 2. Постоплата: строка-заявление ===== -->
      <div
        v-for="a in statements"
        :key="a.id"
        class="am__statement"
        data-level="statement"
        :class="levelClass('statement')"
      >
        <span class="am__rule am__rule--h" aria-hidden="true" />
        <h3 class="am__statement-text">
          <span v-if="a.id === 'postpay'" class="am__statement-lines" aria-hidden="true">
            <span v-for="(line, li) in COPY.statement" :key="line" class="am__clip" :style="{ '--i': li }">{{ line }}</span>
          </span>
          <span v-else aria-hidden="true" class="am__clip">{{ a.title }}</span>
          <span class="doma-sr-only">{{ a.id === 'postpay' ? COPY.statement.join(' ') : a.title }}</span>
          <AdvantageNoteRef :item="a" :href="noteId(a)" :ref-id="refId(a)" />
        </h3>
        <p class="am__statement-caption am__fade">{{ caption(a) }}</p>
      </div>

      <!-- ===== 3. Качество: асимметричная редакционная сетка ===== -->
      <ul
        v-if="quality.length"
        class="am__quality"
        data-level="quality"
        :class="levelClass('quality')"
      >
        <li
          v-for="(a, i) in quality"
          :key="a.id"
          class="am__q"
          :class="[a.slot ? `am__q--${a.slot}` : 'am__q--extra', a.value ? 'is-figure' : 'is-word']"
          :style="{ '--i': i }"
        >
          <p class="am__q-display" aria-hidden="true">
            <span class="am__clip">
              <template v-if="a.value">{{ a.value }}<span class="am__q-unit">{{ a.unit }}</span></template>
              <template v-else>{{ copyOf(a).display ?? a.title }}</template>
            </span>
          </p>
          <h3 class="am__caption am__fade">
            <span aria-hidden="true">{{ caption(a) }}</span>
            <span class="doma-sr-only">{{ a.value ? `${a.title} — ${formatValue(a)}` : a.title }}</span>
            <AdvantageNoteRef :item="a" :href="noteId(a)" :ref-id="refId(a)" />
          </h3>
        </li>
      </ul>

      <AdvantageNotes class="am__notes" :notes="footnotes" />
    </div>
  </section>
</template>

<style scoped>
.am {
  --bg: #f5f3ee;
  --ink: #242824;
  --olive: #68725b;
  --muted: rgb(36 40 36 / 0.56);
  --hair: rgb(36 40 36 / 0.18);
  --ease: cubic-bezier(0.65, 0, 0.35, 1);
  --col-gap: clamp(1rem, 0.4rem + 2vw, 3rem);

  background: var(--bg);
  color: var(--ink);
  font-family: 'Manrope Variable', 'Manrope', var(--doma-font-sans);
}

.am__inner {
  max-inline-size: var(--doma-max-width);
  margin-inline: auto;
  padding: var(--doma-space-xl) var(--doma-gutter);
}

/* ===== Шапка ===== */
.am__head {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  row-gap: var(--doma-space-sm);
  margin-block-end: var(--doma-space-xl);
}

.am__eyebrow {
  grid-column: 1 / -1;
  margin: 0;
  color: var(--olive);
  font-size: var(--doma-fs-xs);
  font-weight: 600;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.am__title {
  grid-column: 1 / 9;
  margin: 0;
  font-size: clamp(2.3rem, 1rem + 4vw, 6.5rem);
  font-weight: 700;
  line-height: 0.95;
  letter-spacing: -0.05em;
  text-wrap: balance;
}

@media (max-width: 1023px) {
  .am__title {
    grid-column: 1 / -1;
  }
}

/* ===== Общие: линии, раскрытие ===== */
.am__rule {
  position: absolute;
  background: var(--hair);
  pointer-events: none;
}

.am__rule--h {
  inset-block-start: 0;
  inset-inline: 0;
  block-size: 1px;
  transform-origin: left;
}

.am__rule--v {
  inset-block: 0;
  inset-inline-start: 0;
  inline-size: 1px;
  transform-origin: top;
}

.am__clip {
  display: inline-block;
}

.am__caption {
  margin: 0;
  max-inline-size: 22ch;
  font-size: var(--doma-fs-md);
  font-weight: 500;
  line-height: 1.3;
  letter-spacing: -0.01em;
  text-wrap: balance;
}

/* ===== 1. Финансы ===== */
.am__figures {
  display: grid;
  grid-template-columns: repeat(var(--cols, 3), minmax(0, 1fr));
  margin: 0;
  padding: 0;
  list-style: none;
  border-block: 1px solid var(--hair);
}

.am__figures[data-count='1'] { --cols: 1; }
.am__figures[data-count='2'] { --cols: 2; }
.am__figures[data-count='4'] { --cols: 4; }

.am__col {
  position: relative;
  display: grid;
  grid-template-rows: 1fr auto;
  gap: var(--doma-space-md);
  padding: var(--doma-space-lg) var(--col-gap);
}

.am__col:first-child {
  padding-inline-start: 0;
}

.am__col:first-child .am__rule--v {
  display: none;
}

.am__big {
  margin: 0;
  font-size: clamp(5rem, 1rem + 10.5vw, 11.25rem);
  font-weight: 600;
  line-height: 0.8;
  letter-spacing: -0.075em;
  white-space: nowrap;
}

.am__unit {
  margin-inline-start: 0.03em;
  font-size: 0.62em;
  color: var(--olive);
  font-weight: 400;
}

/* ===== 2. Постоплата ===== */
.am__statement {
  position: relative;
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  align-items: end;
  gap: var(--doma-space-sm) var(--col-gap);
  padding-block: var(--doma-space-xl);
}

.am__statement + .am__statement {
  padding-block-start: var(--doma-space-lg);
}

.am__statement-text {
  grid-column: 1 / 11;
  margin: 0;
  font-size: clamp(2.6rem, 0.8rem + 5.6vw, 9rem);
  font-weight: 700;
  line-height: 0.92;
  letter-spacing: -0.06em;
}

.am__statement-lines {
  display: grid;
}

.am__statement-lines .am__clip + .am__clip {
  color: var(--olive);
}

.am__statement-caption {
  grid-column: 1 / 7;
  margin: 0;
  color: var(--muted);
  font-size: var(--doma-fs-lg);
  letter-spacing: -0.01em;
}

/* ===== 3. Качество ===== */
.am__quality {
  position: relative;
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  grid-template-rows: auto auto;
  gap: var(--doma-space-lg) var(--col-gap);
  margin: 0;
  padding: var(--doma-space-lg) 0 0;
  list-style: none;
}

.am__quality::before {
  content: '';
  position: absolute;
  inset-block-start: 0;
  inset-inline: 0;
  block-size: 1px;
  background: var(--hair);
  transform-origin: left;
}

.am__q {
  position: relative;
  display: grid;
  align-content: end;
  gap: var(--doma-space-sm);
}

/* 5 лет — самая крупная, слева на две строки */
.am__q--1 {
  grid-column: 1 / 7;
  grid-row: 1 / 3;
}

/* По проекту — справа сверху, средний масштаб */
.am__q--2 {
  grid-column: 7 / 13;
  grid-row: 1;
  padding-inline-start: var(--col-gap);
  border-inline-start: 1px solid var(--hair);
}

/* Премиальные — со смещением вправо, ниже */
.am__q--3 {
  grid-column: 8 / 13;
  grid-row: 2;
}

.am__q--extra {
  grid-column: span 6;
  grid-row: auto;
}

.am__q-display {
  margin: 0;
  font-weight: 700;
  letter-spacing: -0.06em;
  line-height: 0.85;
}

.am__q.is-figure .am__q-display {
  font-size: clamp(8rem, 1rem + 21vw, 28rem);
  font-weight: 600;
  letter-spacing: -0.08em;
  line-height: 0.78;
}

.am__q-unit {
  margin-inline-start: 0.08em;
  color: var(--olive);
  font-size: 0.32em;
  font-weight: 500;
  letter-spacing: -0.03em;
}

.am__q--2 .am__q-display {
  font-size: clamp(2.4rem, 0.8rem + 4.2vw, 6.5rem);
}

.am__q--3 .am__q-display {
  font-size: clamp(2rem, 0.6rem + 3.4vw, 5.25rem);
  font-weight: 300;
  letter-spacing: -0.05em;
}

.am__q .am__caption {
  color: var(--muted);
  font-size: var(--doma-fs-md);
}

.am__q--1 .am__caption {
  color: var(--ink);
  font-size: var(--doma-fs-lg);
  font-weight: 600;
}

.am__notes {
  margin-block-start: var(--doma-space-xl);
  padding-block-start: var(--doma-space-sm);
  border-block-start: 1px solid var(--hair);
}

/* ===== Адаптив ===== */
@media (max-width: 1023px) {
  .am__statement-text {
    grid-column: 1 / -1;
  }

  .am__statement-caption {
    grid-column: 1 / 10;
  }
}

/* мобильные: финансы — строки «цифра | подпись», качество — одна колонка */
@media (max-width: 719px) {
  .am__figures {
    grid-template-columns: 1fr;
  }

  .am__col {
    grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
    grid-template-rows: none;
    align-items: end;
    padding: var(--doma-space-md) 0;
  }

  .am__col + .am__col {
    border-block-start: 1px solid var(--hair);
  }

  .am__rule--v {
    display: none;
  }

  .am__big {
    font-size: clamp(4.25rem, 26vw, 8rem);
  }

  .am__caption {
    padding-block-end: 0.3em;
    font-size: var(--doma-fs-sm);
  }

  .am__statement-caption {
    grid-column: 1 / -1;
    font-size: var(--doma-fs-md);
  }

  .am__quality {
    grid-template-columns: 1fr 1fr;
    grid-template-rows: none;
  }

  .am__q--1 {
    grid-column: 1 / -1;
    grid-row: auto;
  }

  .am__q--2,
  .am__q--3,
  .am__q--extra {
    grid-column: 1 / -1;
    grid-row: auto;
    padding-inline-start: 0;
    border-inline-start: 0;
  }

  .am__q--3 {
    padding-block-start: var(--doma-space-md);
    border-block-start: 1px solid var(--hair);
  }

  .am__q.is-figure .am__q-display {
    font-size: clamp(8rem, 52vw, 14rem);
  }

  .am__q--2 .am__q-display {
    font-size: clamp(2.6rem, 13vw, 4.5rem);
  }

  .am__q--3 .am__q-display {
    font-size: clamp(2.4rem, 12.5vw, 4.25rem);
  }
}

/* ===== Появление ===== */
/* секция проявляется целиком */
.am.is-armed [data-level]:not(.is-shown) {
  opacity: 0;
}

.am.is-armed [data-level].is-shown {
  opacity: 1;
  transition: opacity 0.6s ease;
}

/* линии прорисовываются */
.am.is-armed [data-level]:not(.is-shown) .am__rule--h,
.am.is-armed .am__quality:not(.is-shown)::before {
  transform: scaleX(0);
}

.am.is-armed .am__quality.is-shown::before {
  transition: transform 1.2s var(--ease);
}

.am.is-armed [data-level]:not(.is-shown) .am__rule--v {
  transform: scaleY(0);
}

.am.is-armed [data-level].is-shown .am__rule {
  transition: transform 1.2s var(--ease) calc(var(--i, 0) * 0.12s);
}

/* крупные цифры и слова раскрываются снизу вверх */
.am.is-armed [data-level]:not(.is-shown) .am__clip {
  clip-path: inset(100% 0 0 0);
  transform: translateY(0.12em);
}

.am.is-armed [data-level].is-shown .am__clip {
  clip-path: inset(-0.1em -0.1em -0.15em -0.1em);
  transition:
    clip-path 1.1s var(--ease) calc(0.15s + var(--i, 0) * 0.14s),
    transform 1.1s var(--doma-ease-out) calc(0.15s + var(--i, 0) * 0.14s);
}

/* подписи — следом, по очереди */
.am.is-armed [data-level]:not(.is-shown) .am__fade {
  opacity: 0;
  transform: translateY(0.6rem);
}

.am.is-armed [data-level].is-shown .am__fade {
  transition:
    opacity 0.7s ease calc(0.55s + var(--i, 0) * 0.14s),
    transform 0.8s var(--doma-ease-out) calc(0.55s + var(--i, 0) * 0.14s);
}

/* шапка: заголовок чуть позже подписи */
.am.is-armed .am__head .am__title {
  --i: 1;
}

.am.is-armed .am__head.is-shown .am__fade {
  transition-delay: calc(var(--i, 0) * 0.12s);
}

@media (prefers-reduced-motion: reduce) {
  .am.is-armed [data-level],
  .am.is-armed [data-level] :is(.am__rule, .am__clip, .am__fade),
  .am.is-armed .am__quality::before {
    opacity: 1 !important;
    clip-path: none !important;
    transform: none !important;
    transition: none !important;
  }
}
</style>
