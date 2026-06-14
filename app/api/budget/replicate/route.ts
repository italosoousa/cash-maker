import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { budgetReplicateSchema } from '@/lib/validations/budget'
import { budgetService } from '@/services/budget.service'

export async function POST(request: Request) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })

  const body = await request.json()
  const parsed = budgetReplicateSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
  }

  const result = await budgetService.replicatePrevious(session.user.id, parsed.data.month, parsed.data.year)
  return NextResponse.json({ data: result })
}
