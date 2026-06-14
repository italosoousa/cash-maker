import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { netWorthSnapshotService } from '@/services/net-worth-snapshot.service'

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })

  const data = await netWorthSnapshotService.listHistory(session.user.id)
  return NextResponse.json({ data })
}
