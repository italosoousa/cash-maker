import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { budgetQuerySchema, budgetUpsertSchema } from '@/lib/validations/budget'
import { budgetService } from '@/services/budget.service'
import { currentMonthYearBRT } from '@/lib/utils'

export async function GET(request: Request) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const current = currentMonthYearBRT()
  const raw = {
    month: searchParams.get('month') ?? String(current.month),
    year:  searchParams.get('year')  ?? String(current.year),
  }

  const parsed = budgetQuerySchema.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
  }

  const result = await budgetService.getOverview(session.user.id, parsed.data.month, parsed.data.year)
  return NextResponse.json({ data: result })
}

export async function POST(request: Request) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })

  const body = await request.json()
  const parsed = budgetUpsertSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
  }

  try {
    const budget = await budgetService.upsert(session.user.id, parsed.data)
    return NextResponse.json({ data: budget })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro interno'
    return NextResponse.json({ error: message }, { status: message.includes('não encontrada') ? 404 : 500 })
  }
}
