<script setup lang="ts">
/**
 * Служебная панель стенда /design-preview: независимые переключатели
 * Hero, «Проекты», «Преимущества», «Карта готовых домов», провайдер карты и,
 * в dev, наборы данных и состояния API для крайних случаев.
 * position: fixed — не участвует в потоке и не влияет на композицию.
 * «Свернуть» оставляет маленькую кнопку, «Скрыть» убирает панель целиком
 * (вернуть — Shift+P или убрать ?panel=off из адреса).
 * В production не монтируется (см. страницу).
 */
import { computed, nextTick, ref } from 'vue'
import {
  PREVIEW_ADVANTAGES,
  PREVIEW_COMPLETED_HOUSES,
  PREVIEW_DATASETS,
  PREVIEW_HOUSES_STATES,
  PREVIEW_MAP_PROVIDERS,
  PREVIEW_HEROES,
  PREVIEW_LEGAL,
  PREVIEW_PROJECTS,
  type PreviewAdvantagesId,
  type PreviewCompletedHousesId,
  type PreviewDatasetId,
  type PreviewHousesStateId,
  type PreviewMapProviderId,
  type PreviewHeroId,
  type PreviewLegalId,
  type PreviewProjectsId,
} from '~/data/design-preview'

const hero = defineModel<PreviewHeroId>('hero', { required: true })
const projects = defineModel<PreviewProjectsId>('projects', { required: true })
const advantages = defineModel<PreviewAdvantagesId>('advantages', { required: true })
const completedHouses = defineModel<PreviewCompletedHousesId>('completedHouses', { required: true })
const housesState = defineModel<PreviewHousesStateId>('housesState', { required: true })
const mapProvider = defineModel<PreviewMapProviderId>('mapProvider', { required: true })
const dataset = defineModel<PreviewDatasetId>('dataset', { required: true })
const legal = defineModel<PreviewLegalId>('legal', { required: true })
const props = defineProps<{ showDataset: boolean }>()
const emit = defineEmits<{ hide: [] }>()

const collapsed = ref(false)

interface Row {
  id: string
  label: string
  options: readonly { id: string; label: string }[]
  /** Номера вместо названий на узких экранах. */
  numbered?: boolean
  get: () => string
  set: (id: string) => void
}

const rows = computed<Row[]>(() => {
  const list: Row[] = [
    { id: 'hero', label: 'Hero', options: PREVIEW_HEROES, get: () => hero.value, set: (v) => (hero.value = v as PreviewHeroId) },
    {
      id: 'projects',
      label: 'Проекты',
      options: PREVIEW_PROJECTS,
      numbered: true,
      get: () => projects.value,
      set: (v) => (projects.value = v as PreviewProjectsId),
    },
    {
      id: 'advantages',
      label: 'Преим.',
      options: PREVIEW_ADVANTAGES,
      numbered: true,
      get: () => advantages.value,
      set: (v) => (advantages.value = v as PreviewAdvantagesId),
    },
    {
      id: 'completed-houses',
      label: 'Дома',
      options: PREVIEW_COMPLETED_HOUSES,
      numbered: true,
      get: () => completedHouses.value,
      set: (v) => (completedHouses.value = v as PreviewCompletedHousesId),
    },
    {
      id: 'map',
      label: 'Карта',
      options: PREVIEW_MAP_PROVIDERS,
      get: () => mapProvider.value,
      set: (v) => (mapProvider.value = v as PreviewMapProviderId),
    },
  ]
  if (props.showDataset) {
    list.push(
      { id: 'data', label: 'Данные', options: PREVIEW_DATASETS, get: () => dataset.value, set: (v) => (dataset.value = v as PreviewDatasetId) },
      { id: 'legal', label: 'Сноски', options: PREVIEW_LEGAL, get: () => legal.value, set: (v) => (legal.value = v as PreviewLegalId) },
      {
        id: 'houses',
        label: 'Дома·API',
        options: PREVIEW_HOUSES_STATES,
        get: () => housesState.value,
        set: (v) => (housesState.value = v as PreviewHousesStateId),
      },
    )
  }
  return list
})

/** Радиогруппа со стрелками: фокус двигается вместе с выбором. */
function onKeydown(event: KeyboardEvent, row: Row) {
  const keys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End']
  if (!keys.includes(event.key)) return
  event.preventDefault()
  const list = row.options
  const i = list.findIndex((v) => v.id === row.get())
  const last = list.length - 1
  let next = i
  if (event.key === 'Home') next = 0
  else if (event.key === 'End') next = last
  else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = i === last ? 0 : i + 1
  else next = i === 0 ? last : i - 1
  row.set(list[next]!.id)
  const group = event.currentTarget as HTMLElement
  nextTick(() => (group.querySelectorAll<HTMLElement>('[role="radio"]')[next])?.focus())
}
</script>

<template>
  <aside class="dpp" :class="{ 'is-collapsed': collapsed }" aria-label="Стенд сравнения (только для разработки)">
    <div class="dpp__tools">
      <button
        type="button"
        class="dpp__toggle"
        :aria-expanded="!collapsed"
        aria-controls="dpp-body"
        @click="collapsed = !collapsed"
      >
        <span aria-hidden="true">{{ collapsed ? '◧' : '–' }}</span>
        <span class="doma-sr-only">{{ collapsed ? 'Показать панель' : 'Свернуть панель' }}</span>
      </button>
      <button type="button" class="dpp__toggle" title="Скрыть панель (вернуть — Shift+P)" @click="emit('hide')">
        <span aria-hidden="true">×</span>
        <span class="doma-sr-only">Скрыть панель полностью. Вернуть — Shift+P</span>
      </button>
    </div>

    <div v-show="!collapsed" id="dpp-body" class="dpp__body">
      <div v-for="row in rows" :key="row.id" class="dpp__row">
        <span :id="`dpp-${row.id}`" class="dpp__label">{{ row.label }}</span>
        <div
          class="dpp__group"
          role="radiogroup"
          :aria-labelledby="`dpp-${row.id}`"
          @keydown="onKeydown($event, row)"
        >
          <button
            v-for="(v, i) in row.options"
            :key="v.id"
            type="button"
            role="radio"
            class="dpp__option"
            :aria-checked="row.get() === v.id"
            :tabindex="row.get() === v.id ? 0 : -1"
            :title="v.label"
            @click="row.set(v.id)"
          >
            <template v-if="row.numbered">
              <span class="dpp__num" aria-hidden="true">{{ i + 1 }}</span>
              <span class="dpp__name">{{ v.label }}</span>
            </template>
            <template v-else>{{ v.label }}</template>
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

.dpp__tools {
  display: grid;
  gap: 2px;
}

.dpp.is-collapsed .dpp__tools {
  grid-auto-flow: column;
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
