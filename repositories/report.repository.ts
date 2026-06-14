import { prisma } from '@/lib/prisma'
import { getPeriodRangeUTC } from '@/lib/utils'

export const reportRepository = {
  async getTotalsByType(userId: string, start: Date, end: Date) {
    const rows = await prisma.transaction.groupBy({
      by: ['type'],
      where: { userId, deletedAt: null, date: { gte: start, lt: end } },
      _sum: { amount: true },
    })

    const income  = Number(rows.find(r => r.type === 'INCOME')?._sum.amount  ?? 0)
    const expense = Number(rows.find(r => r.type === 'EXPENSE')?._sum.amount ?? 0)
    return { income, expense }
  },

  async getMonthlyTotals(userId: string, month: number, year: number) {
    const { start, end } = getPeriodRangeUTC(month, year)
    return reportRepository.getTotalsByType(userId, start, end)
  },

  async getCategorySummaries(userId: string, start: Date, end: Date) {
    const rows = await prisma.transaction.groupBy({
      by: ['categoryId'],
      where: { userId, deletedAt: null, type: 'EXPENSE', date: { gte: start, lt: end } },
      _sum: { amount: true },
      _count: { _all: true },
    })

    const validRows = rows.filter((r): r is typeof r & { categoryId: string } => r.categoryId !== null)
    if (validRows.length === 0) return []

    const categories = await prisma.category.findMany({
      where:  { id: { in: validRows.map(r => r.categoryId) } },
      select: { id: true, name: true, icon: true, color: true },
    })

    const total = validRows.reduce((s, r) => s + Number(r._sum.amount ?? 0), 0)

    return validRows.map(r => {
      const cat   = categories.find(c => c.id === r.categoryId)
      const sum   = Number(r._sum.amount ?? 0)
      const count = r._count._all
      return {
        categoryId: r.categoryId,
        name:       cat?.name  ?? 'Outros',
        icon:       cat?.icon  ?? 'tag',
        color:      cat?.color ?? '#9DC4AD',
        total:      sum,
        percentage: total > 0 ? Math.round((sum / total) * 100) : 0,
        transactionCount: count,
        averageTicket: count > 0 ? sum / count : 0,
      }
    }).sort((a, b) => b.total - a.total)
  },

  async getTopExpenses(userId: string, start: Date, end: Date, limit = 5) {
    const rows = await prisma.transaction.findMany({
      where:   { userId, deletedAt: null, type: 'EXPENSE', date: { gte: start, lt: end } },
      include: { category: { select: { name: true, color: true } } },
      orderBy: { amount: 'desc' },
      take:    limit,
    })

    return rows.map(r => ({
      id:            r.id,
      description:   r.description,
      amount:        Number(r.amount),
      date:          r.date.toISOString(),
      categoryName:  r.category?.name  ?? 'Outros',
      categoryColor: r.category?.color ?? '#9DC4AD',
    }))
  },

  async findTransactionsForExport(userId: string, start: Date, end: Date) {
    return prisma.transaction.findMany({
      where:   { userId, deletedAt: null, date: { gte: start, lt: end } },
      include: { category: { select: { name: true } } },
      orderBy: { date: 'asc' },
    })
  },
}
