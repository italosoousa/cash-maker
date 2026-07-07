import { dashboardService } from '@/services/dashboard.service'
import { handleRoute, requireUserId, ok } from '@/lib/api'

/**
 * GET /api/dashboard/banks?importFrom=fatura
 *
 * Retorna resumo por banco para transações importadas.
 * Usado pelo dashboard de Cartão de Crédito e Extrato.
 */
export const GET = handleRoute(async (request: Request) => {
  const userId = await requireUserId()
  const importFrom = new URL(request.url).searchParams.get('importFrom') // 'fatura' | 'extrato'
  return ok(await dashboardService.getBanksSummary(userId, importFrom))
})
