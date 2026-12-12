/**
 * Общая бизнес-логика секции «Проекты»: фильтр по технологии, лимит,
 * ссылки. Визуальная подача — в каждом варианте своя.
 *
 * Порядок важен: сначала фильтруется весь набор, потом применяется лимит,
 * поэтому в узкой категории показываются все её проекты, а не только те,
 * что попали в первые N общего списка.
 */
import { computed, ref, toValue, type MaybeRefOrGetter } from 'vue'
import type { HouseProject, Technology, TechnologyFilter } from '~/types/project'
import { CATALOG_PATH, HOUSE_PROJECTS, PROJECTS_COPY } from '~/data/projects'
import { TECHNOLOGIES } from '~/data/technologies'

export interface ProjectCategory {
  id: TechnologyFilter
  label: string
  short: string
  count: number
}

export function filterProjects(list: readonly HouseProject[], technology: TechnologyFilter) {
  return technology === 'all' ? [...list] : list.filter((p) => p.technology === technology)
}

export function projectHref(project: Pick<HouseProject, 'slug'>) {
  return `${CATALOG_PATH}/${project.slug}`
}

export function catalogHref(technology: TechnologyFilter = 'all') {
  return technology === 'all' ? CATALOG_PATH : `${CATALOG_PATH}?technology=${technology}`
}

export interface ProjectCatalogOptions {
  /** Набор проектов; по умолчанию — общий источник HOUSE_PROJECTS. */
  projects?: MaybeRefOrGetter<readonly HouseProject[] | undefined>
  /** Сколько проектов показать; без лимита — все. */
  limit?: MaybeRefOrGetter<number | undefined>
  initial?: TechnologyFilter
}

export function useProjectCatalog(options: ProjectCatalogOptions = {}) {
  const technology = ref<TechnologyFilter>(options.initial ?? 'all')
  const source = computed(() => toValue(options.projects) ?? HOUSE_PROJECTS)

  const categories = computed<ProjectCategory[]>(() => [
    { id: 'all', label: PROJECTS_COPY.all, short: PROJECTS_COPY.all, count: source.value.length },
    ...TECHNOLOGIES.map((t) => ({
      id: t.id,
      label: t.label,
      short: t.short,
      count: source.value.filter((p) => p.technology === t.id).length,
    })),
  ])

  const filtered = computed(() => filterProjects(source.value, technology.value))
  const visible = computed(() => {
    const limit = toValue(options.limit)
    return limit ? filtered.value.slice(0, limit) : filtered.value
  })
  /** Сколько проектов выбранной категории осталось за лимитом (их видно в каталоге). */
  const remaining = computed(() => filtered.value.length - visible.value.length)
  const isEmpty = computed(() => filtered.value.length === 0)
  /** Заголовок пустого состояния: пустая категория или пустой каталог целиком. */
  const emptyTitle = computed(() => (source.value.length === 0 ? PROJECTS_COPY.empty.titleAll : PROJECTS_COPY.empty.title))
  const activeCategory = computed(() => categories.value.find((c) => c.id === technology.value)!)

  function select(id: TechnologyFilter) {
    technology.value = id
  }

  return {
    technology,
    categories,
    filtered,
    visible,
    remaining,
    isEmpty,
    activeCategory,
    emptyTitle,
    total: computed(() => source.value.length),
    catalogHref: computed(() => catalogHref(technology.value)),
    select,
  }
}

/** Главный проект подборки: первый featured, иначе первый в списке. */
export function pickFeatured(list: readonly HouseProject[]) {
  return list.find((p) => p.featured) ?? list[0]
}

export type { Technology }
