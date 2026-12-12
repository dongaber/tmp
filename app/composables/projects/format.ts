/** Форматирование характеристик проекта для интерфейса. */
import type { HouseProject } from '~/types/project'
import { PROJECTS_COPY } from '~/data/projects'
import { technologyInfo } from '~/data/technologies'

/** Русская форма множественного числа: plural(3, ['спальня', 'спальни', 'спален']). */
export function plural(n: number, forms: readonly [string, string, string]) {
  const a = Math.abs(n) % 100
  const b = a % 10
  if (a > 10 && a < 20) return forms[2]
  if (b > 1 && b < 5) return forms[1]
  if (b === 1) return forms[0]
  return forms[2]
}

const count = (n: number, forms: readonly [string, string, string]) => `${n} ${plural(n, forms)}`

export const formatArea = (p: Pick<HouseProject, 'area'>) => `${p.area} м²`
export const formatFloors = (p: Pick<HouseProject, 'floors'>) => count(p.floors, ['этаж', 'этажа', 'этажей'])
export const formatBedrooms = (p: Pick<HouseProject, 'bedrooms'>) => count(p.bedrooms, ['спальня', 'спальни', 'спален'])
export const formatBathrooms = (p: Pick<HouseProject, 'bathrooms'>) => count(p.bathrooms, ['санузел', 'санузла', 'санузлов'])
export const formatProjectsCount = (n: number) => count(n, ['проект', 'проекта', 'проектов'])

export const technologyLabel = (p: Pick<HouseProject, 'technology'>) => technologyInfo(p.technology).label
export const technologyShort = (p: Pick<HouseProject, 'technology'>) => technologyInfo(p.technology).short

/** Цена или «Стоимость по запросу» — только подтверждённые цены из данных. */
export function formatPrice(p: Pick<HouseProject, 'price' | 'currency'>) {
  if (p.price == null) return PROJECTS_COPY.priceOnRequest
  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: p.currency ?? 'RUB',
    maximumFractionDigits: 0,
  }).format(p.price)
}

export const hasPrice = (p: Pick<HouseProject, 'price'>) => p.price != null

/** Текст для aria-live: «Показано 6 из 8 проектов». */
export function resultsAnnouncement(shown: number, total: number) {
  if (total === 0) return 'Проектов не найдено'
  if (shown === total) return `Показано ${formatProjectsCount(total)}`
  return `Показано ${shown} из ${formatProjectsCount(total)}`
}

/** Двузначный номер: 1 → «01». */
export const pad2 = (n: number) => String(n).padStart(2, '0')
