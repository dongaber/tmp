<script setup lang="ts">
/**
 * Monumental — типографический реестр в языке Hero Monumental.
 * Две главы (Финансы / Строительство): слева закреплённый номер и название
 * главы, справа строки. Строка с числом — гигантская цифра и подпись;
 * строка без числа — сам заголовок набран крупным кеглем на всю ширину.
 * Ни иконок, ни изображений, ни плиток: только шрифт и линейки.
 * Строки проявляются из-под маски при входе в viewport (IntersectionObserver).
 */
import '@fontsource-variable/manrope'
import { onBeforeUnmount, onMounted, reactive, ref, useId } from 'vue'
import type { Advantage } from '~/types/advantage'
import { ADVANTAGES_COPY } from '~/data/advantages'
import { formatValue, pad2, useAdvantages } from '~/composables/advantages/useAdvantages'
import AdvantageNotes from '~/components/advantages/AdvantageNotes.vue'
import AdvantageNoteRef from '~/components/advantages/AdvantageNoteRef.vue'

const props = defineProps<{ advantages?: readonly Advantage[] }>()
const titleId = `${useId()}-title`
const { groups, footnotes, noteId, refId } = useAdvantages(() => props.advantages)


/* ---------- Проявление строк ---------- */
const list = ref<HTMLElement | null>(null)
const armed = ref(false)
const shown = reactive(new Set<string>())
let io: IntersectionObserver | null = null

onMounted(() => {
  const rows = list.value?.querySelectorAll<HTMLElement>('[data-row]')
  if (!rows || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return
  io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return
        shown.add((e.target as HTMLElement).dataset.row!)
        io?.unobserve(e.target)
      }),
    { rootMargin: '0px 0px -12% 0px' },
  )
  rows.forEach((r) => {
    // строки, уже видимые при гидратации, не прячем
    if (r.getBoundingClientRect().top < window.innerHeight * 0.88) shown.add(r.dataset.row!)
    else io!.observe(r)
  })
  armed.value = true
})

onBeforeUnmount(() => io?.disconnect())
</script>

<template>
  <section class="am" :class="{ 'is-armed': armed }" :aria-labelledby="titleId">
    <div class="am__inner">
      <header class="am__head">
        <p class="am__kicker">{{ ADVANTAGES_COPY.kicker }}</p>
        <h2 :id="titleId" class="am__title">{{ ADVANTAGES_COPY.title }}</h2>
      </header>

      <div ref="list" class="am__chapters">
        <section
          v-for="(g, gi) in groups"
          :key="g.id"
          class="am__chapter"
          :aria-labelledby="`${titleId}-${g.id}`"
        >
          <div class="am__aside">
            <p class="am__roman" aria-hidden="true">{{ gi + 1 }}<span>/{{ groups.length }}</span></p>
            <h3 :id="`${titleId}-${g.id}`" class="am__chapter-title">{{ g.label }}</h3>
          </div>

          <ol class="am__rows">
            <li
              v-for="a in g.items"
              :key="a.id"
              class="am__row"
              :class="[a.value ? 'is-figure' : 'is-statement', { 'is-shown': shown.has(a.id) }]"
              :data-row="a.id"
            >
              <span class="am__index" aria-hidden="true">{{ pad2(a.index) }}</span>

              <template v-if="a.value">
                <p class="am__value" aria-hidden="true">
                  <span class="am__mask"><span class="am__lift">{{ a.value }}<small>{{ a.unit }}</small></span></span>
                </p>
                <div class="am__caption">
                  <h4 class="am__name">
                    {{ a.title }}<span class="doma-sr-only"> — {{ formatValue(a) }}</span>
                    <AdvantageNoteRef :item="a" :href="noteId(a)" :ref-id="refId(a)" />
                  </h4>
                  <p v-if="a.description" class="am__desc">{{ a.description }}</p>
                </div>
              </template>

              <template v-else>
                <h4 class="am__statement">
                  <span class="am__mask"><span class="am__lift">{{ a.title }}</span></span>
                  <AdvantageNoteRef :item="a" :href="noteId(a)" :ref-id="refId(a)" />
                </h4>
                <p v-if="a.description" class="am__desc am__desc--statement">{{ a.description }}</p>
              </template>
            </li>
          </ol>
        </section>
      </div>

      <AdvantageNotes class="am__notes" :notes="footnotes" />
    </div>
  </section>
</template>

<style scoped>
.am {
  --bg: var(--doma-paper-50);
  --ink: var(--doma-graphite-950);
  --muted: rgb(14 15 15 / 0.5);
  --rule: rgb(14 15 15 / 0.85);
  --hair: rgb(14 15 15 / 0.14);

  background: var(--bg);
  color: var(--ink);
  font-family: 'Manrope Variable', 'Manrope', var(--doma-font-sans);
}

.am__inner {
  max-inline-size: var(--doma-max-width);
  margin-inline: auto;
  padding: var(--doma-space-xl) var(--doma-gutter);
}

.am__head {
  display: grid;
  gap: var(--doma-space-sm);
  margin-block-end: var(--doma-space-xl);
}

.am__kicker {
  margin: 0;
  color: var(--muted);
  font-size: var(--doma-fs-xs);
  font-weight: 600;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.am__title {
  max-inline-size: 16ch;
  margin: 0;
  font-size: var(--doma-fs-2xl);
  font-weight: 700;
  line-height: 0.92;
  letter-spacing: -0.05em;
  text-wrap: balance;
}

/* ===== Глава ===== */
.am__chapters {
  display: grid;
  gap: var(--doma-space-xl);
}

.am__chapter {
  display: grid;
  grid-template-columns: minmax(0, 3fr) minmax(0, 9fr);
  column-gap: var(--doma-space-md);
  border-block-start: 2px solid var(--rule);
}

.am__aside {
  align-self: start;
  position: sticky;
  inset-block-start: var(--doma-space-md);
  padding-block-start: var(--doma-space-sm);
}

.am__roman {
  margin: 0;
  font-size: clamp(3rem, 1.5rem + 5vw, 9rem);
  font-weight: 200;
  line-height: 0.85;
  letter-spacing: -0.04em;
}

.am__roman span {
  font-size: 0.35em;
  letter-spacing: 0;
  opacity: 0.4;
}

.am__chapter-title {
  margin: 0.75rem 0 0;
  font-size: var(--doma-fs-sm);
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

@media (max-width: 767px) {
  .am__chapter {
    grid-template-columns: 1fr;
  }

  .am__aside {
    position: static;
    display: flex;
    align-items: baseline;
    gap: 1rem;
    padding-block-end: var(--doma-space-sm);
  }

  .am__chapter-title {
    margin: 0;
  }
}

/* ===== Строки ===== */
.am__rows {
  margin: 0;
  padding: 0;
  list-style: none;
}

.am__row {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  align-items: end;
  column-gap: var(--doma-space-md);
  padding-block: var(--doma-space-md);
}

.am__row + .am__row {
  border-block-start: 1px solid var(--hair);
}

.am__index {
  position: absolute;
  inset-block-start: var(--doma-space-sm);
  inset-inline-end: 0;
  color: var(--muted);
  font-size: var(--doma-fs-xs);
  font-variant-numeric: tabular-nums;
}

.am__value {
  margin: 0;
  font-size: clamp(5.5rem, 2rem + 13vw, 19rem);
  font-weight: 300;
  line-height: 0.78;
  letter-spacing: -0.075em;
  font-variant-numeric: lining-nums;
}

.am__value small {
  margin-inline-start: 0.04em;
  font-size: 0.42em;
  font-weight: 400;
  letter-spacing: -0.04em;
}

.am__caption {
  display: grid;
  gap: 0.35rem;
  padding-block-end: 0.4em;
}

.am__name {
  margin: 0;
  font-size: var(--doma-fs-lg);
  font-weight: 600;
  line-height: 1.1;
  letter-spacing: -0.025em;
}

.am__desc {
  margin: 0;
  color: var(--muted);
  font-size: var(--doma-fs-md);
}

.am__row.is-statement {
  grid-template-columns: 1fr;
  row-gap: 0.5rem;
}

.am__statement {
  max-inline-size: 18ch;
  margin: 0;
  padding-inline-end: 3rem;
  font-size: clamp(2.25rem, 1rem + 4.6vw, 7.5rem);
  font-weight: 700;
  line-height: 0.95;
  letter-spacing: -0.055em;
  text-wrap: balance;
}

.am__desc--statement {
  font-size: var(--doma-fs-lg);
}

@media (max-width: 639px) {
  .am__row {
    grid-template-columns: 1fr;
    row-gap: 0.9rem;
  }
}

/* ===== Проявление из-под маски ===== */
.am__mask {
  display: block;
  overflow: hidden;
  /* место под выносные элементы букв */
  padding-block: 0.06em 0.1em;
  margin-block: -0.06em -0.1em;
}

.am__statement .am__mask,
.am__statement .am__lift {
  display: inline;
}

.am__lift {
  display: inline-block;
}

.am.is-armed .am__row:not(.is-shown) .am__lift {
  transform: translateY(105%);
}

.am.is-armed .am__row:not(.is-shown) :is(.am__caption, .am__desc) {
  opacity: 0;
}

.am.is-armed .am__row.is-shown .am__lift {
  transition: transform 1.1s var(--doma-ease-out);
}

.am.is-armed .am__row.is-shown :is(.am__caption, .am__desc) {
  transition: opacity 0.8s ease 0.25s;
}

/* заголовок без числа переносится на несколько строк: вместо маски — проявление всей строки */
.am.is-armed .am__row.is-statement:not(.is-shown) .am__statement {
  opacity: 0;
  transform: translateY(0.35em);
}

.am.is-armed .am__row.is-statement:not(.is-shown) .am__lift {
  transform: none;
}

.am.is-armed .am__row.is-statement.is-shown .am__statement {
  transition:
    transform 1s var(--doma-ease-out),
    opacity 0.8s ease;
}

.am__notes {
  margin-block-start: var(--doma-space-lg);
  padding-block-start: var(--doma-space-sm);
  border-block-start: 1px solid var(--hair);
}

@media (prefers-reduced-motion: reduce) {
  .am.is-armed .am__row :is(.am__lift, .am__caption, .am__desc, .am__statement) {
    opacity: 1 !important;
    transform: none !important;
    transition: none !important;
  }
}
</style>
