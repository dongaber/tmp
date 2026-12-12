/**
 * Общая логика секции «Карта готовых домов» для пяти вариантов:
 * загрузка (SSR), состояния, фильтры, активный объект, синхронизация
 * карты и списка, диалог записи на просмотр.
 *
 * Ничего не знает о картографическом SDK — карта получает отфильтрованный
 * список и activeId через пропсы CompletedHousesMap.
 */
import { computed, onBeforeUnmount, onMounted, ref, watch, type MaybeRefOrGetter, toValue } from 'vue'
import { useFetch } from '#imports'
import type { CompletedHouse, CompletedHousesResponse } from '#shared/types/completed-house'
import type { TechnologyFilter } from '~/types/project'
import { TECHNOLOGIES } from '~/data/technologies'
import { HOUSE_PROJECTS } from '~/data/projects'
import { plural } from '~/composables/projects/format'

export type CompletedHousesState = 'loading' | 'error' | 'empty' | 'empty-filtered' | 'ready'
/** Откуда пришёл выбор: список прокручивает к карточке только при выборе на карте. */
export type SelectSource = 'map' | 'list' | 'auto'

export interface UseCompletedHousesOptions {
  /** Демонстрационный набор (только стенд; сервер всё равно проверяет право). */
  demo?: MaybeRefOrGetter<boolean | undefined>
  /** Проверка состояний на стенде (dev): empty | error | slow. */
  simulate?: MaybeRefOrGetter<string | undefined>
}

export function useCompletedHouses(options: UseCompletedHousesOptions = {}) {
  const query = computed(() => ({
    demo: toValue(options.demo) ? '1' : undefined,
    state: toValue(options.simulate) || undefined,
  }))

  const { data, status, refresh } = useFetch<CompletedHousesResponse>('/api/completed-houses', {
    key: () => `completed-houses:${query.value.demo ?? ''}:${query.value.state ?? ''}`,
    query,
    default: () => ({ houses: [], demo: false }),
  })

  const houses = computed<CompletedHouse[]>(() => data.value?.houses ?? [])
  const isDemo = computed(() => data.value?.demo === true)

  /* ---------- Фильтры ---------- */
  const technology = ref<TechnologyFilter>('all')
  const visitOnly = ref(false)

  const filtered = computed(() =>
    houses.value.filter(
      (h) => (technology.value === 'all' || h.technology === technology.value) && (!visitOnly.value || h.visitAvailable),
    ),
  )

  /** Технологии, которые есть в данных, с количеством (с учётом «можно посетить»). */
  const technologyOptions = computed(() => {
    const base = houses.value.filter((h) => !visitOnly.value || h.visitAvailable)
    return [
      { id: 'all' as TechnologyFilter, label: 'Все', count: base.length },
      ...TECHNOLOGIES.filter((t) => houses.value.some((h) => h.technology === t.id)).map((t) => ({
        id: t.id as TechnologyFilter,
        label: t.short,
        count: base.filter((h) => h.technology === t.id).length,
      })),
    ]
  })

  const visitCount = computed(() => houses.value.filter((h) => h.visitAvailable).length)
  const filtersActive = computed(() => technology.value !== 'all' || visitOnly.value)

  function resetFilters() {
    technology.value = 'all'
    visitOnly.value = false
  }

  /* ---------- Состояние ---------- */
  const state = computed<CompletedHousesState>(() => {
    if (status.value === 'error') return 'error'
    if (status.value === 'pending' || status.value === 'idle') return houses.value.length ? 'ready' : 'loading'
    if (!houses.value.length) return 'empty'
    if (!filtered.value.length) return 'empty-filtered'
    return 'ready'
  })

  /* ---------- Активный объект ---------- */
  const activeId = ref<string | null>(null)
  const lastSource = ref<SelectSource>('auto')
  const active = computed(() => houses.value.find((h) => h.id === activeId.value) ?? null)

  function select(id: string | null, source: SelectSource = 'list') {
    lastSource.value = source
    activeId.value = id
  }

  // активный дом скрыт фильтром — снимаем выбор
  watch(filtered, (list) => {
    if (activeId.value && !list.some((h) => h.id === activeId.value)) activeId.value = null
  })

  /** Первый избранный (или первый) дом — для вариантов, где деталь видна всегда. */
  const preferred = computed(() => filtered.value.find((h) => h.featured) ?? filtered.value[0] ?? null)

  /** Номер дома в общем списке (стабилен при фильтрации). */
  const indexOf = (id: string) => houses.value.findIndex((h) => h.id === id)
  const numberOf = (id: string) => String(indexOf(id) + 1).padStart(2, '0')

  /** Текст для aria-live. */
  const announcement = computed(() => {
    if (state.value === 'loading') return ''
    const n = filtered.value.length
    return `Показано ${n} ${plural(n, ['дом', 'дома', 'домов'])}`
  })

  /* ---------- Запись на просмотр ---------- */
  const visitHouse = ref<CompletedHouse | null>(null)
  const visitOpen = ref(false)
  function openVisit(house: CompletedHouse) {
    if (!house.visitAvailable) return
    visitHouse.value = house
    visitOpen.value = true
  }

  return {
    houses,
    filtered,
    isDemo,
    state,
    refresh,
    technology,
    visitOnly,
    technologyOptions,
    visitCount,
    filtersActive,
    resetFilters,
    activeId,
    active,
    lastSource,
    select,
    preferred,
    numberOf,
    announcement,
    visitHouse,
    visitOpen,
    openVisit,
  }
}

export type CompletedHousesModel = ReturnType<typeof useCompletedHouses>

/* ---------- Форматирование ---------- */

export const formatHouseArea = (h: Pick<CompletedHouse, 'area'>) => `${h.area} м²`
export const formatHouseFloors = (h: Pick<CompletedHouse, 'floors'>) =>
  `${h.floors} ${plural(h.floors, ['этаж', 'этажа', 'этажей'])}`
export const formatHouseBedrooms = (n: number) => `${n} ${plural(n, ['спальня', 'спальни', 'спален'])}`
export const technologyShortOf = (h: Pick<CompletedHouse, 'technology'>) =>
  TECHNOLOGIES.find((t) => t.id === h.technology)?.short ?? ''
export const technologyLabelOf = (h: Pick<CompletedHouse, 'technology'>) =>
  TECHNOLOGIES.find((t) => t.id === h.technology)?.label ?? ''

/** Ссылка на проект каталога, по которому построен дом. */
export function projectOf(h: Pick<CompletedHouse, 'projectId'>) {
  const p = h.projectId ? HOUSE_PROJECTS.find((x) => x.id === h.projectId) : undefined
  return p ? { title: p.title, href: `/projects/${p.slug}` } : null
}

export const formatCoords = (h: Pick<CompletedHouse, 'publicCoordinates'>) => {
  const { lat, lng } = h.publicCoordinates
  return `${lat.toFixed(2)}° с. ш. ${lng.toFixed(2)}° в. д.`
}

/**
 * Синхронизация «карта → список»: при выборе на карте прокручивает
 * собственный скролл-контейнер списка к карточке (страницу не двигает).
 */
export function useListSync(
  list: () => HTMLElement | null,
  model: Pick<CompletedHousesModel, 'activeId' | 'lastSource'>,
) {
  watch(model.activeId, (id) => {
    if (!id || model.lastSource.value !== 'map' || !import.meta.client) return
    requestAnimationFrame(() => {
      const box = list()
      const item = box?.querySelector<HTMLElement>(`[data-house="${CSS.escape(id)}"]`)
      if (!box || !item) return
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      if (box.scrollHeight > box.clientHeight + 1) {
        const top = item.offsetTop - box.offsetTop - box.clientHeight / 2 + item.clientHeight / 2
        box.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' })
      } else if (box.scrollWidth > box.clientWidth + 1) {
        const left = item.offsetLeft - box.offsetLeft - box.clientWidth / 2 + item.clientWidth / 2
        box.scrollTo({ left, behavior: reduced ? 'auto' : 'smooth' })
      }
    })
  })
}

/** Широкий экран. До гидратации считаем широким (как SSR) — без рассинхрона. */
export function useWide(query = '(min-width: 1024px)') {
  const wide = ref(true)
  let mq: MediaQueryList | null = null
  const on = () => (wide.value = mq!.matches)
  onMounted(() => {
    mq = window.matchMedia(query)
    on()
    mq.addEventListener('change', on)
  })
  onBeforeUnmount(() => mq?.removeEventListener('change', on))
  return wide
}
