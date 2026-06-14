import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { accountSchema } from '@/lib/validations/account'
import { accountService } from '@/services/account.service'

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })

  const [{ accounts }, netWorth] = await Promise.all([
    accountService.list(session.user.id),
    accountService.getNetWorth(session.user.id),
  ])

  return NextResponse.json({ data: { accounts, netWorth } })
}

export async function POST(request: Request) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })

  const body   = await request.json()
  const parsed = accountSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 })
  }

  try {
    const account = await accountService.create(session.user.id, parsed.data)
    return NextResponse.json({ data: account }, { status: 201 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro interno'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
