import { reportTrendQuerySchema } from '@/lib/validations/report'
import { reportService } from '@/services/report.service'
import { handleRoute, requireUserId, ok } from '@/lib/api'
import { BadRequest } from '@/lib/errors'

export const GET = handleRoute(async (request: Request) => {
  const userId = await requireUserId()

  const { searchParams } = new URL(request.url)
  const parsed = reportTrendQuerySchema.safeParse({
    months: searchParams.get('months') ?? undefined,
  })
  if (!parsed.success) throw BadRequest(parsed.error.errors[0]?.message ?? 'Parâmetros inválidos')

  return ok(await reportService.getTrend(userId, parsed.data.months))
})
