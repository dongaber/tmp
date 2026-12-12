/**
 * Модель проекта дома — единая для всех вариантов секции «Проекты»,
 * каталога (/projects) и страницы проекта (/projects/[slug]).
 */

/** Технологии строительства. Подписи для интерфейса — в TECHNOLOGIES (data/projects.ts). */
export type Technology = 'aerated-concrete' | 'solid-timber' | 'timber-frame'

export interface TechnologyInfo {
  id: Technology
  /** Полное название: «Каркасная технология». */
  label: string
  /** Короткое название для фильтров и бейджей: «Каркас». */
  short: string
}

export interface ProjectImage {
  /** Запасной источник (PNG/JPEG) — для браузеров без AVIF/WebP. */
  src: string
  /** srcset в AVIF: «/path-800.avif 800w, …». */
  avif?: string
  /** srcset в WebP. */
  webp?: string
  /** Собственный размер файла: задаёт пропорции и защищает от сдвига вёрстки. */
  width: number
  height: number
  /** Пустая строка — изображение декоративное. */
  alt: string
  /** Фокус кадра для кадрирования (object-position), например «30% 60%». */
  focus?: string
  /** Объект вырезан на прозрачном фоне — вариант сам подкладывает фон. */
  cutout?: boolean
}

export interface HouseProject {
  id: string
  slug: string
  title: string
  technology: Technology
  /** Общая площадь, м². */
  area: number
  floors: number
  bedrooms: number
  bathrooms: number
  description: string
  /** Цена указывается только подтверждённая компанией. Нет цены — «по запросу». */
  price?: number
  /** ISO 4217; по умолчанию RUB. */
  currency?: string
  coverImage: ProjectImage
  renderImage?: ProjectImage
  floorPlanImage?: ProjectImage
  gallery: ProjectImage[]
  /** Проект для акцентной подачи (вариант Featured, крупная карточка Gallery). */
  featured: boolean
  tags: string[]
}

export type TechnologyFilter = Technology | 'all'
