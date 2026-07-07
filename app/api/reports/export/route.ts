import { currentMonthYearBRT } from '@/lib/utils'
import { reportExportQuerySchema } from '@/lib/validations/report'
import { reportService } from '@/services/report.service'
import { handleRoute, requireUserId } from '@/lib/api'
import { BadRequest } from '@/lib/errors'

export const GET = handleRoute(async (request: Request) => {
  const userId = await requireUserId()

  const { searchParams } = new URL(request.url)
  const parsed = reportExportQuerySchema.safeParse({
    format: searchParams.get('format') ?? undefined,
    month:  searchParams.get('month')  ?? undefined,
    year:   searchParams.get('year')   ?? undefined,
  })
  if (!parsed.success) throw BadRequest(parsed.error.errors[0]?.message ?? 'Parâmetros inválidos')

  const { month: defaultMonth, year: defaultYear } = currentMonthYearBRT()
  const month = parsed.data.month ?? defaultMonth
  const year  = parsed.data.year  ?? defaultYear

  const csv = await reportService.exportTransactions(userId, month, year)
  const filename = `cashmaker_${String(month).padStart(2, '0')}-${year}.csv`

  // Resposta binária (CSV) — não passa pelo `ok`.
  return new Response(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  })
})
