/**
 * ДЕМОНСТРАЦИОННЫЙ НАБОР — только для стенда /design-preview.
 *
 * Это НЕ реальные построенные дома компании:
 * - названия условные («Демо-объект …»);
 * - точки — центры населённых пунктов Костромской, Ярославской и Ивановской
 *   областей, а не участки;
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

type Seed = Omit<CompletedHouseRecord, 'coverImage' | 'gallery' | 'reviews' | 'published' | 'location' | 'description'> & {
  at: [number, number]
  reviews?: CompletedHouseReviewRecord[]
  description?: string
}

const seeds: Seed[] = [
  {
    id: 'demo-kostroma',
    slug: 'demo-kostroma',
    title: 'Демо-объект «Кострома»',
    projectId: 'p-olha',
    technology: 'timber-frame',
    area: 142,
    floors: 1,
    bedrooms: 3,
    completionYear: 2024,
    region: 'Костромская область',
    locality: 'Кострома',
    publicLocationLabel: 'Кострома',
    at: [57.7677, 40.9264],
    visitAvailable: true,
    featured: true,
    reviews: [
      review('r-kos-1', 'Анна', 'Здесь будет отзыв владельцев о сроках, прорабе и о том, как живётся в доме первую зиму.', {
        date: '2024-11-02',
        rating: 5,
      }),
      review('r-kos-2', 'Семья К.', 'Второй отзыв — проверка списка: короткий текст без оценки и даты.'),
    ],
  },
  {
    id: 'demo-kostroma-district',
    slug: 'demo-kostroma-district',
    title: 'Демо-объект «Костромской район»',
    projectId: 'p-skandi',
    technology: 'timber-frame',
    area: 98,
    floors: 1,
    bedrooms: 2,
    completionYear: 2023,
    region: 'Костромская область',
    locality: 'Никольское',
    publicLocationLabel: 'Костромской район',
    at: [57.83, 40.78],
    visitAvailable: false,
    featured: false,
  },
  {
    id: 'demo-krasnoe',
    slug: 'demo-krasnoe',
    title: 'Демо-объект «Красное-на-Волге»',
    projectId: 'p-kamen',
    technology: 'aerated-concrete',
    area: 154,
    floors: 1,
    bedrooms: 3,
    completionYear: 2024,
    region: 'Костромская область',
    locality: 'Красное-на-Волге',
    publicLocationLabel: 'Красносельский район',
    at: [57.5108, 41.2361],
    visitAvailable: true,
    featured: false,
    reviews: [
      review('r-kra-1', 'Михаил', 'Проверка отзыва с оценкой: несколько предложений о газобетонном доме и отделке.', {
        date: '2025-03-14',
        rating: 5,
      }),
    ],
  },
  {
    id: 'demo-nerekhta',
    slug: 'demo-nerekhta',
    title: 'Демо-объект «Нерехта»',
    projectId: 'p-yasen',
    technology: 'solid-timber',
    area: 176,
    floors: 2,
    bedrooms: 4,
    completionYear: 2022,
    region: 'Костромская область',
    locality: 'Нерехта',
    publicLocationLabel: 'Нерехтский район',
    at: [57.4553, 40.5732],
    visitAvailable: true,
    featured: true,
  },
  {
    id: 'demo-sudislavl',
    slug: 'demo-sudislavl',
    title: 'Демо-объект «Судиславль»',
    projectId: 'p-kedr',
    technology: 'solid-timber',
    area: 210,
    floors: 2,
    bedrooms: 5,
    completionYear: 2023,
    region: 'Костромская область',
    locality: 'Судиславль',
    publicLocationLabel: 'Судиславский район',
    at: [57.8806, 41.7086],
    visitAvailable: false,
    featured: false,
    reviews: [
      review('r-sud-1', 'Ольга и Игорь', 'Проверка длинного отзыва. Здесь владельцы расскажут, как проходила стройка, что было важно на приёмке и почему выбрали брус. Текст специально длиннее, чтобы проверить перенос строк и высоту блока.', {
        date: '2024-06-20',
        rating: 4,
      }),
    ],
  },
  {
    id: 'demo-galich',
    slug: 'demo-galich',
    title: 'Демо-объект «Галич»',
    projectId: 'p-bereg',
    technology: 'timber-frame',
    area: 124,
    floors: 1,
    bedrooms: 3,
    completionYear: 2025,
    region: 'Костромская область',
    locality: 'Галич',
    publicLocationLabel: 'Галичский район',
    at: [58.3814, 42.3483],
    visitAvailable: true,
    featured: false,
  },
  {
    id: 'demo-yaroslavl',
    slug: 'demo-yaroslavl',
    title: 'Демо-объект «Ярославль»',
    projectId: 'p-sosny',
    technology: 'timber-frame',
    area: 168,
    floors: 2,
    bedrooms: 4,
    completionYear: 2024,
    region: 'Ярославская область',
    locality: 'Ярославль',
    publicLocationLabel: 'Ярославский район',
    at: [57.6261, 39.8845],
    visitAvailable: true,
    featured: true,
    reviews: [
      review('r-yar-1', 'Сергей', 'Отзыв без даты, с оценкой — проверка компактной подачи.', { rating: 5 }),
    ],
  },
  {
    id: 'demo-ples',
    slug: 'demo-ples',
    title: 'Демо-объект «Плёс»',
    technology: 'aerated-concrete',
    area: 136,
    floors: 1,
    completionYear: 2021,
    region: 'Ивановская область',
    locality: 'Плёс',
    publicLocationLabel: 'Приволжский район',
    at: [57.4605, 41.5122],
    visitAvailable: false,
    featured: false,
  },
  {
    id: 'demo-kineshma',
    slug: 'demo-kineshma',
    title: 'Демо-объект «Кинешма»',
    projectId: 'p-lipa',
    technology: 'timber-frame',
    area: 116,
    floors: 1,
    bedrooms: 2,
    completionYear: 2025,
    region: 'Ивановская область',
    locality: 'Кинешма',
    publicLocationLabel: 'Кинешемский район',
    at: [57.4425, 42.1689],
    visitAvailable: true,
    featured: false,
  },
  {
    id: 'demo-buy',
    slug: 'demo-buy',
    title: 'Демо-объект «Буй»',
    technology: 'aerated-concrete',
    area: 188,
    floors: 2,
    bedrooms: 4,
    region: 'Костромская область',
    locality: 'Буй',
    publicLocationLabel: 'Буйский район',
    at: [58.4733, 41.5281],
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
