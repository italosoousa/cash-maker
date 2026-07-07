import { prisma } from '@/lib/prisma'

export interface ImportTransactionData {
  type:        'EXPENSE' | 'INCOME'
  amount:      number
  description: string
  date:        string   // YYYY-MM-DD
  categoryId:  string
}

export const importRepository = {
  findUserCategories(userId: string) {
    return prisma.category.findMany({
      where:  { userId },
      select: { id: true, name: true },
    })
  },

  findOwnedCategoryIds(userId: string, ids: string[]) {
    return prisma.category.findMany({
      where:  { id: { in: ids }, userId },
      select: { id: true },
    })
  },

  /** Cria todas as transações atomicamente (RN07). */
  createMany(
    userId: string,
    rows: ImportTransactionData[],
    importFrom: string | null,
    bank: string | null,
  ) {
    return prisma.$transaction(
      rows.map(row =>
        prisma.transaction.create({
          data: {
            type:        row.type,
            amount:      row.amount,
            description: row.description,
            date:        new Date(row.date + 'T12:00:00.000Z'),
            source:      'IMPORT',
            importFrom,
            bank,
            userId,
            categoryId:  row.categoryId,
          },
        }),
      ),
    )
  },
}
