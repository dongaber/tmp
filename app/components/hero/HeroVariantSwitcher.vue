<script setup lang="ts">
/**
 * Служебный переключатель концепций Hero.
 * Фиксированная панель поверх страницы: не участвует в потоке документа
 * и не влияет на композицию Hero. В production не монтируется (см. страницу
 * /hero-preview). Клавиши 1–5 — быстрый выбор, стрелки — внутри группы.
 */
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { HERO_VARIANTS, type HeroVariantId } from '~/data/hero'

const model = defineModel<HeroVariantId>({ required: true })
const collapsed = ref(false)
const buttons = ref<HTMLButtonElement[]>([])

function select(id: HeroVariantId, focus = false) {
  model.value = id
  if (focus) {
    const index = HERO_VARIANTS.findIndex((v) => v.id === id)
    nextTick(() => buttons.value[index]?.focus())
  }
}

function onGroupKeydown(event: KeyboardEvent) {
  const keys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End']
  if (!keys.includes(event.key)) return
  event.preventDefault()
  const current = HERO_VARIANTS.findIndex((v) => v.id === model.value)
  const last = HERO_VARIANTS.length - 1
  let next = current
  if (event.key === 'Home') next = 0
  else if (event.key === 'End') next = last
  else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = current === last ? 0 : current + 1
  else next = current === 0 ? last : current - 1
  select(HERO_VARIANTS[next]!.id, true)
}

function onWindowKeydown(event: KeyboardEvent) {
  if (event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented) return
  const target = event.target as HTMLElement | null
  if (target?.closest('input, textarea, select, [contenteditable="true"]')) return
  const index = Number(event.key) - 1
  const variant = HERO_VARIANTS[index]
  if (variant) select(variant.id)
}

onMounted(() => window.addEventListener('keydown', onWindowKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onWindowKeydown))
</script>

<template>
  <aside class="hvs" :class="{ 'is-collapsed': collapsed }" aria-label="Переключатель концепций Hero (только для разработки)">
    <button
      type="button"
      class="hvs__toggle"
      :aria-expanded="!collapsed"
      aria-controls="hvs-group"
      :title="collapsed ? 'Показать переключатель' : 'Свернуть переключатель'"
      @click="collapsed = !collapsed"
    >
      <span aria-hidden="true">{{ collapsed ? '◧' : '×' }}</span>
      <span class="hvs__sr">{{ collapsed ? 'Показать переключатель' : 'Свернуть переключатель' }}</span>
    </button>

    <div
      v-show="!collapsed"
      id="hvs-group"
      class="hvs__group"
      role="radiogroup"
      aria-label="Концепция Hero"
      @keydown="onGroupKeydown"
    >
      <button
        v-for="(v, i) in HERO_VARIANTS"
        :key="v.id"
        ref="buttons"
        type="button"
        role="radio"
        class="hvs__option"
        :aria-checked="model === v.id"
        :tabindex="model === v.id ? 0 : -1"
        :title="`${v.label} — клавиша ${i + 1}`"
        @click="select(v.id)"
      >
        <span class="hvs__num" aria-hidden="true">{{ i + 1 }}</span>
        <span class="hvs__label">{{ v.label }}</span>
      </button>
    </div>
  </aside>
</template>

<style scoped>
.hvs {
  position: fixed;
  inset-block-end: max(12px, env(safe-area-inset-bottom));
  inset-inline: 0;
  z-index: 2147483000;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 6px;
  margin-inline: auto;
  inline-size: max-content;
  max-inline-size: calc(100vw - 16px);
  padding: 6px;
  border-radius: 999px;
  background: rgb(14 15 15 / 0.82);
  backdrop-filter: blur(12px);
  box-shadow: 0 8px 30px rgb(0 0 0 / 0.3);
  color: #f5f3ee;
  font: 500 13px/1 ui-monospace, "SF Mono", Menlo, Consolas, monospace;
  /* служебный UI не должен анимироваться вместе с Hero */
  contain: layout paint;
}

.hvs__group {
  display: flex;
  gap: 2px;
}

.hvs__option,
.hvs__toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-block-size: 36px;
  min-inline-size: 36px;
  justify-content: center;
  padding-inline: 12px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}

.hvs__toggle {
  padding-inline: 0;
  font-size: 16px;
  opacity: 0.7;
}

.hvs__option:hover {
  background: rgb(245 243 238 / 0.12);
}

.hvs__option[aria-checked='true'] {
  background: #f5f3ee;
  color: #0e0f0f;
}

.hvs__option:focus-visible,
.hvs__toggle:focus-visible {
  outline: 2px solid #d98d68;
  outline-offset: 2px;
}

.hvs__num {
  opacity: 0.55;
}

.hvs__sr {
  position: absolute;
  inline-size: 1px;
  block-size: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

/* На узких экранах подписи прячутся визуально, но остаются доступными. */
@media (max-width: 639px) {
  .hvs__option {
    padding-inline: 0;
  }

  .hvs__label {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .hvs__num {
    opacity: 1;
  }
}
</style>
