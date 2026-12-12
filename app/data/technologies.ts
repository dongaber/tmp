/**
 * Технологии строительства — единый источник подписей для Hero,
 * секции «Проекты», каталога и страниц проектов.
 */
import type { Technology, TechnologyInfo } from '~/types/project'

export const TECHNOLOGIES: readonly TechnologyInfo[] = [
  { id: 'aerated-concrete', label: 'Газосиликатный блок', short: 'Газобетон' },
  { id: 'solid-timber', label: 'Сухой строганый брус', short: 'Брус' },
  { id: 'timber-frame', label: 'Каркасная технология', short: 'Каркас' },
]

export function technologyInfo(id: Technology): TechnologyInfo {
  return TECHNOLOGIES.find((t) => t.id === id)!
}

export function isTechnology(value: unknown): value is Technology {
  return typeof value === 'string' && TECHNOLOGIES.some((t) => t.id === value)
}
