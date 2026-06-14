import { prisma } from '@/lib/prisma'

export const netWorthSnapshotRepository = {
  findHistory(userId: string) {
    return prisma.netWorthSnapshot.findMany({
      where:   { userId },
      orderBy: [{ year: 'asc' }, { month: 'asc' }],
    })
  },

  upsertForMonth(userId: string, month: number, year: number, data: { assets: number; liabilities: number; netWorth: number }) {
    return prisma.netWorthSnapshot.upsert({
      where:  { userId_month_year: { userId, month, year } },
      create: { userId, month, year, ...data },
      update: data,
    })
  },

  async findUserIdsWithActiveAccounts() {
    const rows = await prisma.account.findMany({
      where:    { isActive: true },
      distinct: ['userId'],
      select:   { userId: true },
    })
    return rows.map(r => r.userId)
  },
}
