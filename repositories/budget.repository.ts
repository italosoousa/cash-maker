import { prisma } from '@/lib/prisma'
import { getPeriodRangeUTC } from '@/lib/utils'

export const budgetRepository = {
  findByPeriod(userId: string, month: number, year: number) {
    return prisma.budget.findMany({
      where: { userId, month, year },
      include: { category: { select: { id: true, name: true, icon: true, color: true } } },
    })
  },

  async getSpentByCategory(userId: string, month: number, year: number) {
    const { start, end } = getPeriodRangeUTC(month, year)

    const rows = await prisma.transaction.groupBy({
      by: ['categoryId'],
      where: { userId, deletedAt: null, type: 'EXPENSE', date: { gte: start, lt: end } },
      _sum: { amount: true },
    })

    const validRows = rows.filter((r): r is typeof r & { categoryId: string } => r.categoryId !== null)
    if (validRows.length === 0) return []

    const categories = await prisma.category.findMany({
      where: { id: { in: validRows.map(r => r.categoryId) } },
      select: { id: true, name: true, icon: true, color: true },
    })

    return validRows.map(r => {
      const cat = categories.find(c => c.id === r.categoryId)
      return {
        categoryId: r.categoryId,
        categoryName: cat?.name ?? 'Outros',
        categoryIcon: cat?.icon ?? 'tag',
        categoryColor: cat?.color ?? '#9DC4AD',
        spent: Number(r._sum.amount ?? 0),
      }
    })
  },

  upsert(userId: string, categoryId: string, amount: number, month: number, year: number) {
    return prisma.budget.upsert({
      where: { userId_categoryId_month_year: { userId, categoryId, month, year } },
      update: { amount },
      create: { userId, categoryId, amount, month, year },
    })
  },

  findById(id: string, userId: string) {
    return prisma.budget.findFirst({ where: { id, userId } })
  },

  delete(id: string, userId: string) {
    return prisma.budget.delete({ where: { id, userId } })
  },

  createMany(items: { userId: string; categoryId: string; amount: number; month: number; year: number }[]) {
    return prisma.budget.createMany({ data: items, skipDuplicates: true })
  },
}
