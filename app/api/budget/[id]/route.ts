import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { budgetService } from '@/services/budget.service'

type Params = { params: Promise<{ id: string }> }

export async function DELETE(_: Request, { params }: Params) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })

  const { id } = await params

  try {
    const result = await budgetService.delete(session.user.id, id)
    return NextResponse.json({ data: result })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro interno'
    return NextResponse.json({ error: message }, { status: message.includes('não encontrado') ? 404 : 500 })
  }
}
