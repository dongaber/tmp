/**
 * Стенд /design-preview: сочетания выбранных Hero и вариантов секции «Проекты».
 * Комбинация хранится в URL: /design-preview?hero=monumental&projects=gallery.
 */
export const PREVIEW_HEROES = [
  { id: 'monumental', label: 'Monumental' },
  { id: 'living', label: 'Living' },
] as const

export const PREVIEW_PROJECTS = [
  { id: 'gallery', label: 'Gallery' },
  { id: 'editorial', label: 'Editorial' },
  { id: 'living', label: 'Living' },
  { id: 'showroom', label: 'Showroom' },
  { id: 'cinematic', label: 'Cinematic' },
  { id: 'featured', label: 'Featured' },
] as const

/**
 * Наборы данных для проверки крайних случаев (только dev):
 * full — все проекты, sparse — два проекта, empty — ни одного.
 */
export const PREVIEW_DATASETS = [
  { id: 'full', label: 'Все' },
  { id: 'sparse', label: '2' },
  { id: 'empty', label: '0' },
] as const

export type PreviewHeroId = (typeof PREVIEW_HEROES)[number]['id']
export type PreviewProjectsId = (typeof PREVIEW_PROJECTS)[number]['id']
export type PreviewDatasetId = (typeof PREVIEW_DATASETS)[number]['id']

const has = <T extends { id: string }>(list: readonly T[], value: unknown): value is T['id'] =>
  typeof value === 'string' && list.some((v) => v.id === value)

export const isPreviewHero = (v: unknown): v is PreviewHeroId => has(PREVIEW_HEROES, v)
export const isPreviewProjects = (v: unknown): v is PreviewProjectsId => has(PREVIEW_PROJECTS, v)
export const isPreviewDataset = (v: unknown): v is PreviewDatasetId => has(PREVIEW_DATASETS, v)
