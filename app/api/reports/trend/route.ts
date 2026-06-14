import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { reportTrendQuerySchema } from '@/lib/validations/report'
import { reportService } from '@/services/report.service'

export async function GET(request: Request) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const parsed = reportTrendQuerySchema.safeParse({
    months: searchParams.get('months') ?? undefined,
  })
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })

  const data = await reportService.getTrend(session.user.id, parsed.data.months)

  return NextResponse.json({ data })
}
