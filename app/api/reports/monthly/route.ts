import { currentMonthYearBRT } from '@/lib/utils'
import { reportMonthlyQuerySchema } from '@/lib/validations/report'
import { reportService } from '@/services/report.service'
import { handleRoute, requireUserId, ok } from '@/lib/api'
import { BadRequest } from '@/lib/errors'

export const GET = handleRoute(async (request: Request) => {
  const userId = await requireUserId()

  const { searchParams } = new URL(request.url)
  const parsed = reportMonthlyQuerySchema.safeParse({
    month:   searchParams.get('month')   ?? undefined,
    year:    searchParams.get('year')    ?? undefined,
    compare: searchParams.get('compare') ?? undefined,
  })
  if (!parsed.success) throw BadRequest(parsed.error.errors[0]?.message ?? 'Parâmetros inválidos')

  const { month: defaultMonth, year: defaultYear } = currentMonthYearBRT()
  const month = parsed.data.month ?? defaultMonth
  const year  = parsed.data.year  ?? defaultYear

  return ok(await reportService.getMonthlyReport(userId, month, year, parsed.data.compare))
})
