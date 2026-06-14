import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { currentMonthYearBRT } from '@/lib/utils'
import { reportMonthlyQuerySchema } from '@/lib/validations/report'
import { reportService } from '@/services/report.service'

export async function GET(request: Request) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const parsed = reportMonthlyQuerySchema.safeParse({
    month:   searchParams.get('month')   ?? undefined,
    year:    searchParams.get('year')    ?? undefined,
    compare: searchParams.get('compare') ?? undefined,
  })
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })

  const { month: defaultMonth, year: defaultYear } = currentMonthYearBRT()
  const month = parsed.data.month ?? defaultMonth
  const year  = parsed.data.year  ?? defaultYear

  const data = await reportService.getMonthlyReport(session.user.id, month, year, parsed.data.compare)

  return NextResponse.json({ data })
}
