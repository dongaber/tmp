<script setup lang="ts">
/**
 * Служебная панель стенда /design-preview: два независимых переключателя
 * (Hero и «Проекты») и, в dev, набор данных для крайних случаев.
 * position: fixed — не участвует в потоке и не влияет на композицию.
 * В production не монтируется (см. страницу).
 */
import { nextTick, ref } from 'vue'
import {
  PREVIEW_DATASETS,
  PREVIEW_HEROES,
  PREVIEW_PROJECTS,
  type PreviewDatasetId,
  type PreviewHeroId,
  type PreviewProjectsId,
} from '~/data/design-preview'

const hero = defineModel<PreviewHeroId>('hero', { required: true })
const projects = defineModel<PreviewProjectsId>('projects', { required: true })
const dataset = defineModel<PreviewDatasetId>('dataset', { required: true })
defineProps<{ showDataset: boolean }>()

const collapsed = ref(false)

/** Радиогруппа со стрелками: фокус двигается вместе с выбором. */
function onKeydown<T extends string>(event: KeyboardEvent, list: readonly { id: T }[], current: T, set: (id: T) => void) {
  const keys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End']
  if (!keys.includes(event.key)) return
  event.preventDefault()
  const i = list.findIndex((v) => v.id === current)
  const last = list.length - 1
  let next = i
  if (event.key === 'Home') next = 0
  else if (event.key === 'End') next = last
  else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = i === last ? 0 : i + 1
  else next = i === 0 ? last : i - 1
  set(list[next]!.id)
  const group = event.currentTarget as HTMLElement
  nextTick(() => (group.querySelectorAll<HTMLElement>('[role="radio"]')[next])?.focus())
}
</script>

<template>
  <aside class="dpp" :class="{ 'is-collapsed': collapsed }" aria-label="Стенд сравнения (только для разработки)">
    <button
      type="button"
      class="dpp__toggle"
      :aria-expanded="!collapsed"
      aria-controls="dpp-body"
      @click="collapsed = !collapsed"
    >
      <span aria-hidden="true">{{ collapsed ? '◧' : '×' }}</span>
      <span class="doma-sr-only">{{ collapsed ? 'Показать панель' : 'Свернуть панель' }}</span>
    </button>

    <div v-show="!collapsed" id="dpp-body" class="dpp__body">
      <div class="dpp__row">
        <span :id="'dpp-hero'" class="dpp__label">Hero</span>
        <div
          class="dpp__group"
          role="radiogroup"
          aria-labelledby="dpp-hero"
          @keydown="onKeydown($event, PREVIEW_HEROES, hero, (id) => (hero = id))"
        >
          <button
            v-for="v in PREVIEW_HEROES"
            :key="v.id"
            type="button"
            role="radio"
            class="dpp__option"
            :aria-checked="hero === v.id"
            :tabindex="hero === v.id ? 0 : -1"
            @click="hero = v.id"
          >
            {{ v.label }}
          </button>
        </div>
      </div>

      <div class="dpp__row">
        <span id="dpp-projects" class="dpp__label">Проекты</span>
        <div
          class="dpp__group"
          role="radiogroup"
          aria-labelledby="dpp-projects"
          @keydown="onKeydown($event, PREVIEW_PROJECTS, projects, (id) => (projects = id))"
        >
          <button
            v-for="(v, i) in PREVIEW_PROJECTS"
            :key="v.id"
            type="button"
            role="radio"
            class="dpp__option"
            :aria-checked="projects === v.id"
            :tabindex="projects === v.id ? 0 : -1"
            :title="v.label"
            @click="projects = v.id"
          >
            <span class="dpp__num" aria-hidden="true">{{ i + 1 }}</span>
            <span class="dpp__name">{{ v.label }}</span>
          </button>
        </div>
      </div>

      <div v-if="showDataset" class="dpp__row">
        <span id="dpp-data" class="dpp__label">Данные</span>
        <div
          class="dpp__group"
          role="radiogroup"
          aria-labelledby="dpp-data"
          @keydown="onKeydown($event, PREVIEW_DATASETS, dataset, (id) => (dataset = id))"
        >
          <button
            v-for="v in PREVIEW_DATASETS"
            :key="v.id"
            type="button"
            role="radio"
            class="dpp__option"
            :aria-checked="dataset === v.id"
            :tabindex="dataset === v.id ? 0 : -1"
            @click="dataset = v.id"
          >
            {{ v.label }}
          </button>
        </div>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.dpp {
  position: fixed;
  inset-block-end: max(10px, env(safe-area-inset-bottom));
  inset-inline-start: 50%;
  z-index: 2147483000;
  display: flex;
  align-items: flex-start;
  gap: 4px;
  max-inline-size: calc(100vw - 16px);
  padding: 5px;
  border-radius: 14px;
  background: rgb(14 15 15 / 0.86);
  backdrop-filter: blur(12px);
  box-shadow: 0 8px 30px rgb(0 0 0 / 0.3);
  color: #f5f3ee;
  font: 500 12px/1 ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
  transform: translateX(-50%);
  contain: layout paint;
}

.dpp__body {
  display: grid;
  gap: 3px;
  min-inline-size: 0;
}

.dpp__row {
  display: flex;
  align-items: center;
  gap: 6px;
  min-inline-size: 0;
}

.dpp__label {
  flex: none;
  inline-size: 4.5em;
  padding-inline-start: 4px;
  opacity: 0.55;
  font-size: 10px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.dpp__group {
  display: flex;
  gap: 2px;
  min-inline-size: 0;
  overflow-x: auto;
  scrollbar-width: none;
}

.dpp__option,
.dpp__toggle {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-block-size: 30px;
  min-inline-size: 30px;
  padding-inline: 9px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}

.dpp__toggle {
  padding-inline: 0;
  font-size: 15px;
  opacity: 0.7;
}

.dpp__option:hover {
  background: rgb(245 243 238 / 0.12);
}

.dpp__option[aria-checked='true'] {
  background: #f5f3ee;
  color: #0e0f0f;
}

.dpp__num {
  opacity: 0.55;
}

.dpp__option:focus-visible,
.dpp__toggle:focus-visible {
  outline: 2px solid #f5f3ee;
  outline-offset: 2px;
}

/* узкие экраны: номера вместо названий проектов */
@media (max-width: 719px) {
  .dpp__name {
    display: none;
  }

  .dpp__num {
    opacity: 1;
  }

  .dpp__label {
    inline-size: auto;
  }
}
</style>
