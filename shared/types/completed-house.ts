/**
 * Готовые дома — реально построенные объекты. Отдельная сущность,
 * не путать с проектами каталога (HouseProject), доступными для заказа.
 *
 * Здесь только ПУБЛИЧНАЯ модель: то, что уходит в браузер. Приватные
 * данные (точный адрес, точные координаты, контакты владельцев, согласия)
 * живут только на сервере — server/utils/completed-houses.ts — и
 * отсекаются при преобразовании в публичную модель.
 */

/** Совпадает с Technology из app/types/project.ts. */
export type CompletedHouseTechnology = 'aerated-concrete' | 'solid-timber' | 'timber-frame'

/**
 * approximate — согласованная приблизительная точка (населённый пункт,
 * район); exact — точка, опубликованная с письменного разрешения владельца.
 */
export type LocationPrecision = 'approximate' | 'exact'

export interface GeoPoint {
  lat: number
  lng: number
}

/** Структурно совместимо с ProjectImage (app/types/project.ts). */
export interface CompletedHouseImage {
  src: string
  avif?: string
  webp?: string
  width: number
  height: number
  alt: string
  focus?: string
  cutout?: boolean
}

/** Отзыв публикуется только при согласии автора (проверяется на сервере). */
export interface CompletedHouseReview {
  id: string
  /** Как автор согласился быть подписанным: «Анна», «Семья Петровых». */
  authorDisplayName: string
  text: string
  /** ISO-дата. */
  date?: string
  /** 1…5. */
  rating?: number
  photo?: CompletedHouseImage
  videoUrl?: string
}

export interface CompletedHouse {
  id: string
  slug: string
  title: string
  /** id проекта каталога, по которому построен дом. */
  projectId?: string
  technology: CompletedHouseTechnology
  /** м². */
  area: number
  floors: number
  bedrooms?: number
  completionYear?: number
  /** «Московская область». */
  region: string
  /** «Истра». */
  locality: string
  /** Подпись местоположения для интерфейса: «Истринский район». */
  publicLocationLabel: string
  /** Согласованная публичная точка — не точный адрес частного дома. */
  publicCoordinates: GeoPoint
  locationPrecision: LocationPrecision
  description: string
  coverImage: CompletedHouseImage
  gallery: CompletedHouseImage[]
  reviews: CompletedHouseReview[]
  /** Владельцы согласны на показ дома. */
  visitAvailable: boolean
  featured: boolean
}

export interface CompletedHousesResponse {
  houses: CompletedHouse[]
  /** Данные демонстрационные (только стенд). */
  demo: boolean
}

/* ---------- Заявки ---------- */

export const COMPLETED_HOUSE_VISIT = 'completed_house_visit' as const

export interface CompletedHouseVisitRequest {
  type: typeof COMPLETED_HOUSE_VISIT
  completedHouseId: string
  name: string
  phone: string
  /** YYYY-MM-DD. */
  preferredDate?: string
  comment?: string
  consent: true
  /** Заявка со стенда на демо-данных. */
  demo?: boolean
}

export interface LeadResponse {
  ok: true
  /** Заявка не ушла в CRM: демо-режим стенда. */
  demo: boolean
}
