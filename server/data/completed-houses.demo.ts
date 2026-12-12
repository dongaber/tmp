/**
 * ДЕМОНСТРАЦИОННЫЙ НАБОР — только для стенда /design-preview.
 *
 * Это НЕ реальные построенные дома компании:
 * - названия условные («Демо-объект …»);
 * - точки — центры населённых пунктов Подмосковья, а не участки;
 * - изображения — рендеры одного дома из Hero, а не фотографии объектов;
 * - отзывы — служебные тексты для проверки вёрстки, помечены как демо.
 * Сервер отдаёт набор только в dev или при NUXT_PUBLIC_DESIGN_PREVIEW_PANEL=true
 * (см. demoAllowed). В production используется server/data/completed-houses.ts.
 */
import type { CompletedHouseImage } from '#shared/types/completed-house'
import type { CompletedHouseRecord, CompletedHouseReviewRecord } from '../utils/completed-houses'

const W = [800, 1200, 1672]

function render(name: string, alt: string, focus?: string): CompletedHouseImage {
  const set = (ext: string) => W.map((w) => `/images/hero/optimized/${name}-${w}.${ext} ${w}w`).join(', ')
  return {
    src: `/images/hero/${name}.png`,
    avif: set('avif'),
    webp: set('webp'),
    width: 1672,
    height: 941,
    alt: `Демо-изображение: ${alt}`,
    focus,
    cutout: true,
  }
}

const gallery = (title: string) => [
  render('house-lifestyle', `${title} — дом на участке`),
  render('house-realistic', `${title} — фасад и терраса`),
  render('house-clay', `${title} — архитектурная модель`),
  render('house-frame', `${title} — несущий каркас`),
]

function review(id: string, author: string, text: string, extra: Partial<CompletedHouseReviewRecord> = {}): CompletedHouseReviewRecord {
  return {
    id,
    authorDisplayName: `${author} (демо)`,
    text: `Демонстрационный отзыв для проверки вёрстки. ${text}`,
    consent: { publish: true },
    ...extra,
  }
}

type Seed = Omit<CompletedHouseRecord, 'coverImage' | 'gallery' | 'reviews' | 'published' | 'location' | 'region' | 'description'> & {
  at: [number, number]
  reviews?: CompletedHouseReviewRecord[]
  description?: string
}

const seeds: Seed[] = [
  {
    id: 'demo-istra',
    slug: 'demo-istra',
    title: 'Демо-объект «Истра»',
    projectId: 'p-olha',
    technology: 'timber-frame',
    area: 142,
    floors: 1,
    bedrooms: 3,
    completionYear: 2024,
    locality: 'Истра',
    publicLocationLabel: 'Истра, Московская область',
    at: [55.9147, 36.8597],
    visitAvailable: true,
    featured: true,
    reviews: [
      review('r-istra-1', 'Анна', 'Здесь будет отзыв владельцев о сроках, прорабе и о том, как живётся в доме первую зиму.', {
        date: '2024-11-02',
        rating: 5,
      }),
      review('r-istra-2', 'Семья К.', 'Второй отзыв — проверка списка: короткий текст без оценки и даты.'),
    ],
  },
  {
    id: 'demo-dedovsk',
    slug: 'demo-dedovsk',
    title: 'Демо-объект «Дедовск»',
    projectId: 'p-skandi',
    technology: 'timber-frame',
    area: 98,
    floors: 1,
    bedrooms: 2,
    completionYear: 2023,
    locality: 'Дедовск',
    publicLocationLabel: 'Дедовск, Истринский округ',
    at: [55.87, 37.124],
    visitAvailable: false,
    featured: false,
  },
  {
    id: 'demo-nakhabino',
    slug: 'demo-nakhabino',
    title: 'Демо-объект «Нахабино»',
    projectId: 'p-kamen',
    technology: 'aerated-concrete',
    area: 154,
    floors: 1,
    bedrooms: 3,
    completionYear: 2024,
    locality: 'Нахабино',
    publicLocationLabel: 'Нахабино, Красногорский округ',
    at: [55.8436, 37.1789],
    visitAvailable: true,
    featured: false,
    reviews: [
      review('r-nakh-1', 'Михаил', 'Проверка отзыва с оценкой: несколько предложений о газобетонном доме и отделке.', {
        date: '2025-03-14',
        rating: 5,
      }),
    ],
  },
  {
    id: 'demo-sloboda',
    slug: 'demo-sloboda',
    title: 'Демо-объект «Павловская Слобода»',
    projectId: 'p-yasen',
    technology: 'solid-timber',
    area: 176,
    floors: 2,
    bedrooms: 4,
    completionYear: 2022,
    locality: 'Павловская Слобода',
    publicLocationLabel: 'Павловская Слобода, Истринский округ',
    at: [55.8167, 37.0833],
    visitAvailable: true,
    featured: true,
  },
  {
    id: 'demo-zvenigorod',
    slug: 'demo-zvenigorod',
    title: 'Демо-объект «Звенигород»',
    projectId: 'p-kedr',
    technology: 'solid-timber',
    area: 210,
    floors: 2,
    bedrooms: 5,
    completionYear: 2023,
    locality: 'Звенигород',
    publicLocationLabel: 'Звенигород, Одинцовский округ',
    at: [55.7336, 36.8553],
    visitAvailable: false,
    featured: false,
    reviews: [
      review('r-zven-1', 'Ольга и Игорь', 'Проверка длинного отзыва. Здесь владельцы расскажут, как проходила стройка, что было важно на приёмке и почему выбрали брус. Текст специально длиннее, чтобы проверить перенос строк и высоту блока.', {
        date: '2024-06-20',
        rating: 4,
      }),
    ],
  },
  {
    id: 'demo-ruza',
    slug: 'demo-ruza',
    title: 'Демо-объект «Руза»',
    projectId: 'p-bereg',
    technology: 'timber-frame',
    area: 124,
    floors: 1,
    bedrooms: 3,
    completionYear: 2025,
    locality: 'Руза',
    publicLocationLabel: 'Руза, Московская область',
    at: [55.7016, 36.1957],
    visitAvailable: true,
    featured: false,
  },
  {
    id: 'demo-dmitrov',
    slug: 'demo-dmitrov',
    title: 'Демо-объект «Дмитров»',
    projectId: 'p-sosny',
    technology: 'timber-frame',
    area: 168,
    floors: 2,
    bedrooms: 4,
    completionYear: 2024,
    locality: 'Дмитров',
    publicLocationLabel: 'Дмитров, Московская область',
    at: [56.3436, 37.5206],
    visitAvailable: true,
    featured: true,
    reviews: [
      review('r-dmit-1', 'Сергей', 'Отзыв без даты, с оценкой — проверка компактной подачи.', { rating: 5 }),
    ],
  },
  {
    id: 'demo-sergiev-posad',
    slug: 'demo-sergiev-posad',
    title: 'Демо-объект «Сергиев Посад»',
    technology: 'aerated-concrete',
    area: 136,
    floors: 1,
    completionYear: 2021,
    locality: 'Сергиев Посад',
    publicLocationLabel: 'Сергиев Посад, Московская область',
    at: [56.315, 38.135],
    visitAvailable: false,
    featured: false,
  },
  {
    id: 'demo-chekhov',
    slug: 'demo-chekhov',
    title: 'Демо-объект «Чехов»',
    projectId: 'p-lipa',
    technology: 'timber-frame',
    area: 116,
    floors: 1,
    bedrooms: 2,
    completionYear: 2025,
    locality: 'Чехов',
    publicLocationLabel: 'Чехов, Московская область',
    at: [55.148, 37.4772],
    visitAvailable: true,
    featured: false,
  },
  {
    id: 'demo-kolomna',
    slug: 'demo-kolomna',
    title: 'Демо-объект «Коломна»',
    technology: 'aerated-concrete',
    area: 188,
    floors: 2,
    bedrooms: 4,
    locality: 'Коломна',
    publicLocationLabel: 'Коломна, Московская область',
    at: [55.103, 38.7531],
    visitAvailable: false,
    featured: false,
  },
]

const TECH_TEXT = {
  'timber-frame': 'каркасный дом',
  'solid-timber': 'дом из сухого строганого бруса',
  'aerated-concrete': 'дом из газосиликатного блока',
} as const

export const COMPLETED_HOUSE_DEMO_RECORDS: readonly CompletedHouseRecord[] = seeds.map(({ at, reviews, description, ...s }) => ({
  ...s,
  region: 'Московская область',
  description:
    description ??
    `Демонстрационное описание: ${TECH_TEXT[s.technology]} ${s.area} м². Здесь будет рассказ о задаче семьи, участке, сроках строительства и решениях, которые приняли вместе с владельцами.`,
  coverImage: render('house-lifestyle', `${s.title} — дом на участке`),
  gallery: gallery(s.title),
  reviews: reviews ?? [],
  published: true,
  location: {
    approximate: { lat: at[0], lng: at[1] },
    exactPublicationConsent: false,
  },
}))
