import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { accountUpdateSchema } from '@/lib/validations/account'
import { accountService } from '@/services/account.service'

type Params = { params: Promise<{ id: string }> }

export async function PATCH(request: Request, { params }: Params) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })

  const { id } = await params
  const body   = await request.json()
  const parsed = accountUpdateSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 })
  }

  try {
    const account = await accountService.update(session.user.id, id, parsed.data)
    return NextResponse.json({ data: account })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro interno'
    return NextResponse.json({ error: message }, { status: message.includes('não encontrada') ? 404 : 500 })
  }
}

export async function DELETE(_: Request, { params }: Params) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })

  const { id } = await params

  try {
    const account = await accountService.delete(session.user.id, id)
    return NextResponse.json({ data: { id: account.id } })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro interno'
    const status = message.includes('não encontrada') ? 404 : message.includes('vinculadas') ? 409 : 500
    return NextResponse.json({ error: message }, { status })
  }
}
