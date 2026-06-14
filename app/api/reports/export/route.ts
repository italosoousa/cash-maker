import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { currentMonthYearBRT } from '@/lib/utils'
import { reportExportQuerySchema } from '@/lib/validations/report'
import { reportService } from '@/services/report.service'

export async function GET(request: Request) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const parsed = reportExportQuerySchema.safeParse({
    format: searchParams.get('format') ?? undefined,
    month:  searchParams.get('month')  ?? undefined,
    year:   searchParams.get('year')   ?? undefined,
  })
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })

  const { month: defaultMonth, year: defaultYear } = currentMonthYearBRT()
  const month = parsed.data.month ?? defaultMonth
  const year  = parsed.data.year  ?? defaultYear

  const csv = await reportService.exportTransactions(session.user.id, month, year)

  const filename = `cashmaker_${String(month).padStart(2, '0')}-${year}.csv`

  return new Response(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  })
}
