/**
 * GET /api/completed-houses — публичный список построенных домов.
 *
 * ?demo=1 — демонстрационный набор (только dev или стенд с включённой панелью).
 * ?state=empty|error|slow — проверка состояний интерфейса (только dev).
 * Ответ собирается из приватных записей через toPublicHouse: точные адреса,
 * точки и контакты владельцев сюда не попадают.
 */
import type { CompletedHousesResponse } from '#shared/types/completed-house'
import { COMPLETED_HOUSE_RECORDS } from '../data/completed-houses'
import { COMPLETED_HOUSE_DEMO_RECORDS } from '../data/completed-houses.demo'

export default defineEventHandler(async (event): Promise<CompletedHousesResponse> => {
  const query = getQuery(event)
  const demo = query.demo === '1' && demoAllowed()

  if (import.meta.dev) {
    if (query.state === 'error') throw createError({ statusCode: 503, statusMessage: 'Demo error' })
    if (query.state === 'slow') await new Promise((r) => setTimeout(r, 2500))
    if (query.state === 'empty') return { houses: [], demo }
  }

  setHeader(event, 'Cache-Control', demo ? 'no-store' : 'public, max-age=300, stale-while-revalidate=3600')
  return {
    houses: publicHouses(demo ? COMPLETED_HOUSE_DEMO_RECORDS : COMPLETED_HOUSE_RECORDS),
    demo,
  }
})
