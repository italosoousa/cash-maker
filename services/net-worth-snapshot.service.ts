import { netWorthSnapshotRepository } from '@/repositories/net-worth-snapshot.repository'
import { accountService } from '@/services/account.service'
import type { NetWorthSnapshotData } from '@/types'

function toData(s: { month: number; year: number; assets: { toString(): string }; liabilities: { toString(): string }; netWorth: { toString(): string } }): NetWorthSnapshotData {
  return {
    month:       s.month,
    year:        s.year,
    assets:      Number(s.assets),
    liabilities: Number(s.liabilities),
    netWorth:    Number(s.netWorth),
  }
}

/** Mês/ano de `now` em America/Sao_Paulo (BRT) — mesmo padrão de services/saving-plan-snapshot.service.ts */
export function monthYearBRT(now: Date): { month: number; year: number } {
  const [year, month] = now
    .toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })
    .split('-')
    .map(Number)
  return { month, year }
}

export const netWorthSnapshotService = {
  async listHistory(userId: string): Promise<NetWorthSnapshotData[]> {
    const snapshots = await netWorthSnapshotRepository.findHistory(userId)
    return snapshots.map(toData)
  },

  async upsertCurrentMonth(userId: string, now: Date = new Date()) {
    const { month, year } = monthYearBRT(now)
    const netWorth = await accountService.getNetWorth(userId)
    return netWorthSnapshotRepository.upsertForMonth(userId, month, year, netWorth)
  },

  async runMonthlySnapshot(now: Date = new Date()) {
    const userIds = await netWorthSnapshotRepository.findUserIdsWithActiveAccounts()

    let processed = 0
    const errors: string[] = []

    for (const userId of userIds) {
      try {
        await this.upsertCurrentMonth(userId, now)
        processed++
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        errors.push(`[${userId}] ${msg}`)
      }
    }

    return { processed, errors, total: userIds.length }
  },
}
