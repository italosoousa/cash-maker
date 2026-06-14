import { NextResponse }              from 'next/server'
import { fixedExpenseService }       from '@/services/fixed-expense.service'
import { savingPlanSnapshotService } from '@/services/saving-plan-snapshot.service'
import { netWorthSnapshotService }   from '@/services/net-worth-snapshot.service'

/**
 * POST /api/cron/fixed-expenses
 *
 * Chamado pelo Vercel Cron (vercel.json) todo dia às 00:01 BRT (03:01 UTC).
 * Também pode ser chamado manualmente por serviços externos com o CRON_SECRET.
 *
 * Segurança: verifica o header Authorization: Bearer <CRON_SECRET>
 * para impedir execução não autorizada.
 */
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET
  const auth   = request.headers.get('authorization')

  if (!secret || auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
  }

  try {
    const result = await fixedExpenseService.runCron()

    console.log(
      `[cron/fixed-expenses] processed=${result.processed} total=${result.total}`,
      result.errors.length ? `errors=${JSON.stringify(result.errors)}` : '',
    )

    const now = new Date()
    const day = Number(now.toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }).split('-')[2])

    const data: {
      fixedExpenses: typeof result
      savingPlanSnapshots?: Awaited<ReturnType<typeof savingPlanSnapshotService.runMonthlySnapshot>>
      netWorthSnapshots?: Awaited<ReturnType<typeof netWorthSnapshotService.runMonthlySnapshot>>
    } = {
      fixedExpenses: result,
    }

    if (day === 1) {
      const snapshotResult = await savingPlanSnapshotService.runMonthlySnapshot(now)

      console.log(
        `[cron/fixed-expenses] saving-plan-snapshots processed=${snapshotResult.processed} total=${snapshotResult.total}`,
        snapshotResult.errors.length ? `errors=${JSON.stringify(snapshotResult.errors)}` : '',
      )

      data.savingPlanSnapshots = snapshotResult

      const netWorthResult = await netWorthSnapshotService.runMonthlySnapshot(now)

      console.log(
        `[cron/fixed-expenses] net-worth-snapshots processed=${netWorthResult.processed} total=${netWorthResult.total}`,
        netWorthResult.errors.length ? `errors=${JSON.stringify(netWorthResult.errors)}` : '',
      )

      data.netWorthSnapshots = netWorthResult
    }

    return NextResponse.json({ data })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro interno'
    console.error('[cron/fixed-expenses] fatal error:', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

// Vercel Cron usa GET para health-check — retorna 200 para não derrubar o cron
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET
  const auth   = request.headers.get('authorization')

  if (!secret || auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
  }

  return NextResponse.json({ status: 'ok' })
}
