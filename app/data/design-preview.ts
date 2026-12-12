/**
 * Стенд /design-preview: сочетания выбранных Hero, вариантов секций
 * «Проекты», «Преимущества» и «Карта готовых домов». Комбинация хранится в URL:
 * /design-preview?hero=monumental&projects=gallery&advantages=bento&completedHouses=atlas.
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

export const PREVIEW_ADVANTAGES = [
  { id: 'bento', label: 'Bento' },
  { id: 'monumental', label: 'Monumental' },
  { id: 'living', label: 'Living' },
  { id: 'architectural', label: 'Architectural' },
  { id: 'confidence', label: 'Confidence' },
] as const

export const PREVIEW_COMPLETED_HOUSES = [
  { id: 'architectural', label: 'Architectural Map' },
  { id: 'immersive', label: 'Immersive Map' },
  { id: 'living', label: 'Living Geography' },
  { id: 'atlas', label: 'Geographic Atlas' },
  { id: 'collection', label: 'Map & Collection' },
] as const

/**
 * Состояния «Карты готовых домов» (только dev): демо-набор, пустой ответ,
 * ошибка API, медленный ответ.
 */
export const PREVIEW_HOUSES_STATES = [
  { id: 'demo', label: 'Демо' },
  { id: 'empty', label: '0' },
  { id: 'error', label: 'Ошибка' },
  { id: 'slow', label: 'Медл.' },
] as const

/** Провайдер карты: auto — Яндекс при наличии ключа, schematic — всегда схема. */
export const PREVIEW_MAP_PROVIDERS = [
  { id: 'auto', label: 'Авто' },
  { id: 'schematic', label: 'Схема' },
] as const

/** Сноски к финансовым условиям (только dev): нет / демо-текст для проверки вёрстки. */
export const PREVIEW_LEGAL = [
  { id: 'none', label: 'Нет' },
  { id: 'demo', label: 'Демо' },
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
export type PreviewAdvantagesId = (typeof PREVIEW_ADVANTAGES)[number]['id']
export type PreviewLegalId = (typeof PREVIEW_LEGAL)[number]['id']
export type PreviewCompletedHousesId = (typeof PREVIEW_COMPLETED_HOUSES)[number]['id']
export type PreviewHousesStateId = (typeof PREVIEW_HOUSES_STATES)[number]['id']
export type PreviewMapProviderId = (typeof PREVIEW_MAP_PROVIDERS)[number]['id']

const has = <T extends { id: string }>(list: readonly T[], value: unknown): value is T['id'] =>
  typeof value === 'string' && list.some((v) => v.id === value)

export const isPreviewHero = (v: unknown): v is PreviewHeroId => has(PREVIEW_HEROES, v)
export const isPreviewProjects = (v: unknown): v is PreviewProjectsId => has(PREVIEW_PROJECTS, v)
export const isPreviewDataset = (v: unknown): v is PreviewDatasetId => has(PREVIEW_DATASETS, v)
export const isPreviewAdvantages = (v: unknown): v is PreviewAdvantagesId => has(PREVIEW_ADVANTAGES, v)
export const isPreviewLegal = (v: unknown): v is PreviewLegalId => has(PREVIEW_LEGAL, v)
export const isPreviewCompletedHouses = (v: unknown): v is PreviewCompletedHousesId => has(PREVIEW_COMPLETED_HOUSES, v)
export const isPreviewHousesState = (v: unknown): v is PreviewHousesStateId => has(PREVIEW_HOUSES_STATES, v)
export const isPreviewMapProvider = (v: unknown): v is PreviewMapProviderId => has(PREVIEW_MAP_PROVIDERS, v)
