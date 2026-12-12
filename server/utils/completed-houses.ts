/**
 * Серверный слой «Готовых домов»: приватная запись → публичная модель.
 *
 * Приватные поля (точный адрес, точная точка, контакты владельца, согласия)
 * есть только здесь и никогда не попадают в ответ API и клиентский bundle:
 * публичная модель собирается по белому списку полей, а не копированием.
 */
import type {
  CompletedHouse,
  CompletedHouseImage,
  CompletedHouseReview,
  GeoPoint,
} from '#shared/types/completed-house'

export interface CompletedHouseReviewRecord extends CompletedHouseReview {
  consent: {
    /** Автор согласился на публикацию отзыва и подписи. */
    publish: boolean
    /** Отдельное согласие на публикацию фото/видео. */
    media?: boolean
  }
}

export interface CompletedHouseRecord
  extends Omit<CompletedHouse, 'reviews' | 'publicCoordinates' | 'locationPrecision'> {
  /** Дом можно показывать на сайте (согласие владельца на публикацию). */
  published: boolean
  location: {
    /** Согласованная приблизительная точка: населённый пункт или район. */
    approximate: GeoPoint
    /** ПРИВАТНО. Точная точка участка. */
    exact?: GeoPoint
    /** ПРИВАТНО. Сообщается только после согласования визита. */
    exactAddress?: string
    /** Владелец письменно разрешил публиковать точную точку. */
    exactPublicationConsent: boolean
  }
  /** ПРИВАТНО. Контакты владельца для согласования визитов. */
  owner?: { name?: string; phone?: string; email?: string }
  reviews: CompletedHouseReviewRecord[]
}

const publicImage = (i: CompletedHouseImage): CompletedHouseImage => ({
  src: i.src,
  avif: i.avif,
  webp: i.webp,
  width: i.width,
  height: i.height,
  alt: i.alt,
  focus: i.focus,
  cutout: i.cutout,
})

function publicReview(r: CompletedHouseReviewRecord): CompletedHouseReview {
  const media = r.consent.media === true
  return {
    id: r.id,
    authorDisplayName: r.authorDisplayName,
    text: r.text,
    date: r.date,
    rating: r.rating,
    photo: media && r.photo ? publicImage(r.photo) : undefined,
    videoUrl: media ? r.videoUrl : undefined,
  }
}

export function toPublicHouse(r: CompletedHouseRecord): CompletedHouse {
  const exact = r.location.exactPublicationConsent && r.location.exact
  return {
    id: r.id,
    slug: r.slug,
    title: r.title,
    projectId: r.projectId,
    technology: r.technology,
    area: r.area,
    floors: r.floors,
    bedrooms: r.bedrooms,
    completionYear: r.completionYear,
    region: r.region,
    locality: r.locality,
    publicLocationLabel: r.publicLocationLabel,
    publicCoordinates: exact ? { ...r.location.exact! } : { ...r.location.approximate },
    locationPrecision: exact ? 'exact' : 'approximate',
    description: r.description,
    coverImage: publicImage(r.coverImage),
    gallery: r.gallery.map(publicImage),
    reviews: r.reviews.filter((x) => x.consent.publish).map(publicReview),
    visitAvailable: r.visitAvailable,
    featured: r.featured,
  }
}

export const publicHouses = (records: readonly CompletedHouseRecord[]) =>
  records.filter((r) => r.published).map(toPublicHouse)

/** Демо-данные разрешены только в dev или на стенде с включённой панелью. */
export function demoAllowed() {
  return import.meta.dev || useRuntimeConfig().public.designPreviewPanel === true
}
