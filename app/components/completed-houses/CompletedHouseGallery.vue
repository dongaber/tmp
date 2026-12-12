<script setup lang="ts">
/**
 * Фотогалерея объекта: один кадр + стрелки, счётчик и миниатюры.
 * Пропорции кадра фиксированы (aspect-ratio) — без сдвига вёрстки.
 * Клавиатура: ←/→ на области галереи. Смена кадра и смена объекта — crossfade
 * (старое фото гаснет, новое проявляется поверх); новый набор фото начинается с первого.
 */
import { computed, ref, watch } from 'vue'
import type { CompletedHouseImage } from '#shared/types/completed-house'
import ProjectPicture from '~/components/projects/ProjectPicture.vue'

const props = withDefaults(
  defineProps<{
    images: CompletedHouseImage[]
    label: string
    sizes?: string
    ratio?: string
    thumbs?: boolean
    tone?: 'light' | 'dark'
    eager?: boolean
  }>(),
  { sizes: '(max-width: 899px) 100vw, 50vw', ratio: '16 / 10', thumbs: true, tone: 'light', eager: false },
)

const index = ref(0)
watch(
  () => props.images,
  () => (index.value = 0),
)
const count = computed(() => props.images.length)
const current = computed(() => props.images[index.value] ?? props.images[0])

function go(d: number) {
  if (count.value < 2) return
  index.value = (index.value + d + count.value) % count.value
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'ArrowRight') go(1)
  else if (e.key === 'ArrowLeft') go(-1)
  else return
  e.preventDefault()
}
</script>

<template>
  <div
    v-if="current"
    class="chg"
    :class="`chg--${tone}`"
    role="group"
    aria-roledescription="галерея"
    :aria-label="label"
    @keydown="onKey"
  >
    <div class="chg__frame" :style="{ aspectRatio: ratio }">
      <Transition name="chg-fade">
        <ProjectPicture
          :key="`${label}|${current.src}|${index}`"
          class="chg__pic"
        :class="{ 'is-cutout': current.cutout }"
          :image="current"
          :sizes="sizes"
          :fit="current.cutout ? 'contain' : 'cover'"
          :eager="eager && index === 0"
        />
      </Transition>
      <template v-if="count > 1">
        <button type="button" class="chg__nav chg__nav--prev" aria-label="Предыдущее фото" @click="go(-1)">
          <span aria-hidden="true">←</span>
        </button>
        <button type="button" class="chg__nav chg__nav--next" aria-label="Следующее фото" @click="go(1)">
          <span aria-hidden="true">→</span>
        </button>
        <p class="chg__count" aria-live="polite">{{ index + 1 }} / {{ count }}</p>
      </template>
    </div>

    <ul v-if="thumbs && count > 1" class="chg__thumbs">
      <li v-for="(img, i) in images" :key="img.src + i">
        <button
          type="button"
          class="chg__thumb"
          :aria-label="`Фото ${i + 1}`"
          :aria-current="i === index ? 'true' : undefined"
          @click="index = i"
        >
          <ProjectPicture :image="img" sizes="96px" :fit="img.cutout ? 'contain' : 'cover'" decorative />
        </button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.chg {
  --chg-bg: #e4e0d6;
  --chg-btn: rgb(245 243 238 / 0.92);
  --chg-fg: #242824;

  display: grid;
  gap: 0.5rem;
  min-inline-size: 0;
}

.chg--dark {
  --chg-bg: #3a4336;
  --chg-btn: rgb(29 34 27 / 0.85);
  --chg-fg: #f5f3ee;
}

.chg__frame {
  position: relative;
  overflow: hidden;
  border-radius: inherit;
  background: var(--chg-bg);
}

.chg__pic {
  position: absolute;
  inset: 0;
}

.chg-fade-enter-active,
.chg-fade-leave-active {
  transition: opacity 0.6s ease;
}

.chg-fade-enter-from,
.chg-fade-leave-to {
  opacity: 0;
}

.chg__pic.is-cutout {
  inset: 6%;
}

.chg__nav {
  position: absolute;
  inset-block-start: 50%;
  display: grid;
  place-items: center;
  inline-size: 40px;
  block-size: 40px;
  border: 0;
  border-radius: 50%;
  background: var(--chg-btn);
  color: var(--chg-fg);
  font-size: 1rem;
  translate: 0 -50%;
  cursor: pointer;
}

.chg__nav--prev {
  inset-inline-start: 10px;
}

.chg__nav--next {
  inset-inline-end: 10px;
}

.chg__count {
  position: absolute;
  inset-block-end: 10px;
  inset-inline-end: 10px;
  margin: 0;
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
  background: var(--chg-btn);
  color: var(--chg-fg);
  font: 600 0.75rem/1 'JetBrains Mono Variable', 'JetBrains Mono', var(--doma-font-mono);
}

.chg__thumbs {
  display: flex;
  gap: 0.375rem;
  margin: 0;
  padding: 0;
  overflow-x: auto;
  list-style: none;
  scrollbar-width: none;
}

.chg__thumb {
  display: block;
  inline-size: 4.5rem;
  aspect-ratio: 16 / 10;
  padding: 0;
  overflow: hidden;
  border: 1px solid transparent;
  border-radius: 4px;
  background: var(--chg-bg);
  opacity: 0.6;
  cursor: pointer;
  transition: opacity 0.2s ease, border-color 0.2s ease;
}

.chg__thumb :deep(.pp) {
  inline-size: 100%;
  block-size: 100%;
}

.chg__thumb[aria-current='true'] {
  border-color: var(--chg-fg);
  opacity: 1;
}

.chg__nav:focus-visible,
.chg__thumb:focus-visible {
  outline: 2px solid var(--chg-fg);
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  .chg-fade-enter-active,
  .chg-fade-leave-active {
    transition: none;
  }
}
</style>
